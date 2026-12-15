// @flow
import { t } from 'fork/i18n'
import * as React from "react";
import { Color } from "three/src/math/Color.js";
import math from "utils/mathjs";
import {
  isBoolean,
  isEqualNumerically,
  isReal,
  validateReal,
  validateVector,
  isVector,
  validateFunctionSignature,
  hasFunctionSignature,
} from "./helpers";
import diffWithSets from "utils/shallowDiffWithSets";
import live from "services/liveRegistry";
import { lighten } from "utils/colors";
import { triangleTable } from "utils/marchingCubes/triangleTable";
import { colorMaps } from "constants/colors";

type MathBoxNode = any;

type HandlerNodes = {
  renderNodes: MathBoxNode,
  dataNodes: MathBoxNode,
  groupNode: MathBoxNode,
  root: MathBoxNode,
};

export type HandledProps = {
  [string]: any,
};

export type ErrorMap = {
  [string]: Error | null,
};

export type Props = HandledProps & {
  id: string,
  children?: React.Node,
  mathbox?: MathBoxNode, // supplied by parent during render
  mathboxParent?: MathBoxNode, // supplied by parent during render
  handleErrors: (
    errors: ErrorMap,
    id: string,
    updatedProps: HandledProps
  ) => void,
};

type Handler = (
  nodes: HandlerNodes,
  props: Props,
  handlers: { [string]: Handler }
) => void | ErrorMap;
type Handlers = { [string]: Handler };

interface MathBoxComponent {
  mathboxRender: (MathBoxNode) => MathBoxNode;
  dataNodeNames: ?Array<string>;
  renderNodeNames: ?Array<string>;
  handlers: Handlers;
}

class AbstractMBC extends React.Component<Props> {
  mathbox: MathBoxNode; // root node
  mathboxNode: MathBoxNode; // node for this component
  oldProps = {};
  diffProps: {
    added: Set<string>,
    deleted: Set<string>,
    unchanged: Set<string>,
    updated: Set<string>,
  } = {
    added: new Set(),
    deleted: new Set(),
    unchanged: new Set(),
    updated: new Set(),
  };

  static defaultProps = {
    handleErrors: AbstractMBC.defaultHandleErrors,
  };

  shouldComponentUpdate = (nextProps: Props) => {
    // fork: compare with what MathBox really shows, which during animation
    // is newer than this.props
    this.oldProps = this.liveProps || this.props;
    this.liveProps = null;
    this.diffProps = diffWithSets(this.oldProps, nextProps);
    const { added, deleted, updated, unchanged } = this.diffProps;
    for (const prop of updated) {
      if (isEqualNumerically(this.oldProps[prop], nextProps[prop])) {
        updated.delete(prop);
        unchanged.add(prop);
      }
    }
    return updated.size !== 0 || added.size !== 0 || deleted.size !== 0;
  };

  componentDidMount = () => {
    if (this.props.mathboxParent) {
      // $FlowFixMe: this.mathboxRender is abstract
      this.mathboxNode = this.mathboxRender(this.props.mathboxParent);
      this.mathbox = this.props.mathbox;
    } else {
      throw ReferenceError(
        `${this.constructor.name} called without a 'mathboxParent' property.`
      );
    }

    live.components.set(this.props.id, this);
    this.forceUpdate();
    // render method only updates updated props, need to update all on mount
    this.updateHandledProps(this.props);
  };

  componentWillUnmount = () => {
    live.components.delete(this.props.id);
    this.mathboxNode.remove();
  };

  renderChildren = () => {
    if (!this.props.children) {
      return null;
    }
    return React.Children.map(this.props.children, (child) =>
      React.cloneElement(child, {
        mathboxParent: this.mathboxNode,
        mathbox: this.mathbox,
      })
    );
  };

  render() {
    if (this.mathboxNode) {
      return this.renderChildren();
    }
    return null;
  }

  getNodes(nodeNames: ?Array<string>) {
    return nodeNames
      ? this.mathboxNode.select(nodeNames.join(", "))
      : undefined;
  }

  // fork: used by the animation engine instead of a React update
  applyLive(changes: Object) {
    if (!this.mathboxNode) return;
    const current = this.liveProps || this.props;
    const changed = {};
    Object.keys(changes).forEach((prop) => {
      if (!isEqualNumerically(current[prop], changes[prop])) {
        changed[prop] = changes[prop];
      }
    });
    if (Object.keys(changed).length === 0) return;
    this.liveProps = { ...current, ...changed };
    // render errors are not dispatched to the store while animating
    this.updateHandledProps(changed, this.liveProps, true);
  }

  updateHandledProps(
    propsToUpdate: HandledProps,
    allProps: Object = this.liveProps || this.props,
    silent: boolean = false
  ) {
    const nodes = {
      // $FlowFixMe: this.dataNodeNames is abstract
      dataNodes: this.getNodes(this.dataNodeNames),
      // $FlowFixMe: this.renderNodeNames is abstract
      renderNodes: this.getNodes(this.renderNodeNames),
      groupNode: this.mathboxNode,
      root: this.mathbox,
    };

    const errors = {};
    Object.keys(propsToUpdate).forEach((prop) => {
      // $FlowFixMe: this.handlers is abstract
      if (this.handlers.hasOwnProperty(prop)) {
        try {
          // $FlowFixMe: this.handlers is abstract
          const extraErrors = this.handlers[prop](
            nodes,
            allProps,
            this.handlers
          );
          if (extraErrors) {
            Object.keys(extraErrors).forEach((key) => {
              errors[key] = extraErrors[key];
            });
          }
        } catch (error) {
          errors[prop] = error;
        }
      }
    });

    if (!silent) {
      this.props.handleErrors(errors, this.props.id, propsToUpdate);
    }
  }

  static defaultHandleErrors(
    errors: ErrorMap,
    id: string,
    updatedProps: HandledProps
  ) {
    if (Object.keys(errors).length === 0) {
      return;
    }
    Object.keys(errors).forEach((propName) => {
      console.warn(errors[propName]);
    });
  }

  componentDidUpdate() {
    const differing = [
      ...this.diffProps.updated,
      ...this.diffProps.added,
    ].reduce((acc, prop) => {
      acc[prop] = this.props[prop];
      return acc;
    }, {});
    this.updateHandledProps(differing);
  }
}

function makeSetProperty(propName, validator: ?Function) {
  return ({ renderNodes }: HandlerNodes, handledProps: HandledProps) => {
    if (validator) {
      validator(handledProps[propName]);
    }
    return renderNodes.set(propName, handledProps[propName]);
  };
}

const universalHandlers = {
  opacity: makeSetProperty("opacity", validateReal),
  zBias: makeSetProperty("zBias", validateReal),
  zIndex: makeSetProperty("zIndex", validateReal),
  zOrder: makeSetProperty("zOrder", validateReal),
  color: makeSetProperty("color"),
  calculatedVisibility: function(nodes: HandlerNodes, props: Props) {
    const { calculatedVisibility, useCalculatedVisibility } = props;
    if (useCalculatedVisibility) {
      if (isBoolean(calculatedVisibility) || isReal(calculatedVisibility)) {
        nodes.groupNode.set("visible", !!calculatedVisibility);
      }
    }
  },
  visible: function(nodes: HandlerNodes, props: Props) {
    if (!props.useCalculatedVisibility) {
      nodes.groupNode.set("visible", props.visible);
    }
  },
};

const lineLikeHandlers = {
  size: makeSetProperty("size", validateReal),
  width: makeSetProperty("width", validateReal),
  start: makeSetProperty("start"),
  end: makeSetProperty("end"),
};

const surfaceHandlers = {
  shaded: makeSetProperty("shaded"),
};

function makeHandleLabel(dataOffset) {
  return (nodes: HandlerNodes, handledProps: HandledProps) => {
    const data = [...Array(dataOffset).fill(""), handledProps.label];
    nodes.groupNode.select("format.label").set("data", data);
  };
}

// fork: the label of a point / line / vector has the colour of the object
function handleColorWithLabel(nodes: HandlerNodes, handledProps: HandledProps) {
  const { color } = handledProps;
  nodes.renderNodes.set("color", color);
  nodes.groupNode.select("label.label").set("color", color);
}

// fork: label font size is a setting (was fixed at 16)
function handleLabelSize(nodes: HandlerNodes, handledProps: HandledProps) {
  const { labelSize } = handledProps;
  validateReal(labelSize);
  nodes.groupNode.select("label.label").set("size", Math.max(1, labelSize));
}

function handleLabelVisible(nodes: HandlerNodes, handledProps: HandledProps) {
  nodes.groupNode
    .select("label.label")
    .set("visible", handledProps.labelVisible);
}

function scaleToUnit(x: number, xMin: number, xMax: number) {
  return (x - xMin) / (xMax - xMin);
}

export class Camera extends AbstractMBC implements MathBoxComponent {
  // NOTE: MathBox seems to have some issues with orthographic cameras:
  // A type: "orthographic" key can be provided to the camera config during
  // mathbox initialization, but sprites are rendered upside-down.
  //
  // As a workaround, I'm using dolly zoom to get an orthographic-like effect.
  // See, for example, https://docs.unity3d.com/Manual/DollyZoom.html
  dataNodeNames = ["camera"];
  renderNodeNames = null;
  handlers: Handlers;
  isOrthographic: boolean;
  dollyZoomFactor: number;

  constructor(props: Props) {
    super(props);
    this.isOrthographic = false;
    this.dollyZoomFactor = 50; // zoom factor that corresponds to orthographic
    this.currentDolly = 1; // zoom factor currently applied
    this.handlers = {
      relativePosition: Camera.handleRelativePosition,
      relativeLookAt: Camera.handleRelativeLookAt,
      isRotateEnabled: Camera.handleIsRotateEnabled,
      isZoomEnabled: Camera.handleIsZoomEnabled,
      isPanEnabled: Camera.handlePanIsPanEnabled,
      computedPosition: this.handleComputedPosition,
      computedLookAt: Camera.handleComputedLookAt,
      useComputed: this.handleUseComputed,
      isOrthographic: this.handleIsOrthographic,
      perspective: this.handleIsOrthographic,
    };
  }

  static frustumHeightAtDistance(fovDegrees: number, distance: number) {
    return 2 * distance * Math.tan((0.5 * fovDegrees * Math.PI) / 180);
  }
  static fovForHeightAndDistance(height: number, distance: number) {
    return (2 * Math.atan((0.5 * height) / distance) * 180) / Math.PI;
  }

  static dollyZoom(mathboxRoot: MathBoxNode, zoomFactor: number) {
    const { camera, controls } = mathboxRoot.three;
    const d1 = camera.position.distanceTo(controls.target);
    const fov1 = camera.fov;
    const h = Camera.frustumHeightAtDistance(fov1, d1);
    const d2 = d1 * zoomFactor;
    const fov2 = Camera.fovForHeightAndDistance(h, d2);

    // This tells mathBox to account for the zoom when drawing lines/points
    mathboxRoot.set("focus", mathboxRoot.get("focus") * zoomFactor);

    Camera.translateForDollyZoom(camera, controls, zoomFactor);
    camera.fov = fov2;
  }

  static translateForDollyZoom(camera: any, controls: any, zoomFactor: number) {
    const d = camera.position.distanceTo(controls.target);
    camera.translateZ(d * (zoomFactor - 1));
  }

  // fork: perspective in [0, 1]: 1 = ordinary perspective, 0 = orthographic-like.
  // The dolly factor is dollyZoomFactor^(1 - perspective).
  handleIsOrthographic = (nodes: HandlerNodes, handledProps: HandledProps) => {
    const { isOrthographic } = handledProps;
    let p = Number(handledProps.perspective);
    if (!(p >= 0 && p <= 1)) p = 1;
    const target = isOrthographic ? this.dollyZoomFactor : Math.pow(this.dollyZoomFactor, 1 - p);
    this.isOrthographic = !!isOrthographic;
    const ratio = target / this.currentDolly;
    if (Math.abs(ratio - 1) < 1e-9) {
      return;
    }
    Camera.dollyZoom(nodes.root, ratio);
    this.currentDolly = target;
  };

  static handlePanIsPanEnabled(
    nodes: HandlerNodes,
    handledProps: HandledProps
  ) {
    const { root } = nodes;
    root.three.controls.enablePan = handledProps.isPanEnabled;
  }

  static handleIsZoomEnabled(nodes: HandlerNodes, handledProps: HandledProps) {
    const { root } = nodes;
    root.three.controls.enableZoom = handledProps.isZoomEnabled;
  }

  static handleIsRotateEnabled(
    nodes: HandlerNodes,
    handledProps: HandledProps
  ) {
    const { root } = nodes;
    root.three.controls.enableRotate = handledProps.isRotateEnabled;
  }

  static handleRelativePosition(
    nodes: HandlerNodes,
    handledProps: HandledProps
  ) {
    const { dataNodes } = nodes;
    const { relativePosition } = handledProps;
    dataNodes.set("position", relativePosition);
  }

  static handleRelativeLookAt(nodes: HandlerNodes, handledProps: HandledProps) {
    // MathBox Camera lookAt prop seems to do nothing. Set the target of threejs
    // OrbitControls object instead
    const { root } = nodes;
    const { relativeLookAt } = handledProps;
    root.three.controls.target.set(...relativeLookAt);
  }

  handleUseComputed = (nodes: HandlerNodes, handledProps: HandledProps) => {
    const { computedPosition, computedLookAt } = handledProps;
    if (isVector(computedPosition, 3)) {
      this.handleComputedPosition(nodes, handledProps);
    }
    if (isVector(computedLookAt, 3)) {
      Camera.handleComputedLookAt(nodes, handledProps);
    }
  };

  handleComputedPosition = (
    nodes: HandlerNodes,
    handledProps: HandledProps
  ) => {
    const { computedPosition, useComputed } = handledProps;
    validateVector(computedPosition, 3);
    if (!useComputed) {
      return;
    }
    const { root } = nodes;
    // range is an array of 4 THREE.Vector2 objects
    const cartesian = root.select("cartesian");
    const relPosition = Camera.toRelativeCoords(computedPosition, cartesian);
    // set position directly on camera object, not in mathBox
    root.three.camera.position.set(...relPosition);

    if (this.currentDolly !== 1) {
      const { camera, controls } = root.three;
      Camera.translateForDollyZoom(camera, controls, this.currentDolly);
    }
  };

  static handleComputedLookAt(nodes: HandlerNodes, handledProps: HandledProps) {
    const { computedLookAt, useComputed } = handledProps;
    validateVector(computedLookAt, 3);
    if (!useComputed) {
      return;
    }
    const { root } = nodes;
    // range is an array of 4 THREE.Vector2 objects
    const cartesian = root.select("cartesian");
    const relLookAt = Camera.toRelativeCoords(computedLookAt, cartesian);
    // set position directly on camera object, not in mathBox
    root.three.controls.target.set(...relLookAt);
  }

  static toRelativeCoords(
    coords: Array<number>,
    cartesian: MathBoxNode
  ): Array<number> {
    // Converts from cartesian's coordinates to relative coordinates
    // input box:
    //  [xMin, xMax] by [yMin, yMax] by [zMin, zMax] from range
    // output box:
    //  [-scale.x, +scale.x] by [-scale.y, +scale.y] by [-scale.z, +scale.z]

    const range: Array<{ x: number, y: number }> = cartesian.get("range");
    const scale: Array<number> = cartesian.get("scale").toArray();

    return coords.map((coord, index) => {
      const { y: max, x: min } = range[index];
      const b = -(max + min) / (max - min);
      const a = 2 / (max - min);
      return (a * coord + b) * scale[index];
    });
  }

  mathboxRender = (parent) => {
    const group = parent.group({ classes: ["camera"] });

    group.camera({ proxy: true });
    return group;
  };
}

// fork: a transform node shared by the graphics of one folder
export class FolderGroup extends AbstractMBC {
  dataNodeNames = null;
  renderNodeNames = null;
  handlers = {
    matrix: (nodes, props) => {
      nodes.groupNode.set("matrix", props.matrix);
    },
  };

  mathboxRender = (parent) => parent.transform();

  // React unmounts a parent before its children, so remove this node after theirs
  componentWillUnmount = () => {
    live.components.delete(this.props.id);
    const node = this.mathboxNode;
    setTimeout(() => node.remove());
  };
}

export class Cartesian extends AbstractMBC implements MathBoxComponent {
  dataNodeNames = ["cartesian"];
  renderNodeNames = null;
  handlers = {};

  mathboxRender = (parent) => {
    const node = parent.cartesian({
      range: [[-5, 5], [-5, 5], [-5, 5]],
      scale: [2, 2, 1],
    });
    return node;
  };
}

function vec3ToArray(vec3Object: { x?: number, y?: number, z?: number }) {
  const { x = 0, y = 0, z = 0 } = vec3Object;
  return [x, y, z];
}

export class Axis extends AbstractMBC implements MathBoxComponent {
  dataNodeNames = null;
  renderNodeNames = ["axis"];
  handlers = {
    ...universalHandlers,
    // not using lineLikeHandlers because axis doesn't have start/end.
    // fork: colour and width also drive ticks and labels, not only the axis line
    color: Axis.handleColor,
    width: Axis.handleWidth,
    // the arrowhead is size*width pixels: scaled up so that the default size 2 is clearly visible
    size: (nodes, props) => nodes.renderNodes.set("size", 8 * props.size),
    // now the rest
    label: Axis.handleLabel,
    labelVisible: handleLabelVisible,
    labelSize: Axis.handleLabelSize,
    min: Axis.handleMin,
    max: Axis.handleMax,
    axis: Axis.handleAxis,
    scale: Axis.handleScale,
    ticksVisible: Axis.handleTicksVisible,
    // fork: arrowhead at the positive end (its size follows the "size" setting)
    arrow: (nodes, props) => nodes.renderNodes.set("end", Boolean(props.arrow)),
  };

  static handleColor(nodes: HandlerNodes, handledProps: HandledProps) {
    const { color } = handledProps;
    nodes.renderNodes.set("color", color);
    nodes.groupNode.select("ticks").set("color", color);
    nodes.groupNode.select("label").set("color", color);
  }

  static handleWidth(nodes: HandlerNodes, handledProps: HandledProps) {
    const { width } = handledProps;
    validateReal(width);
    nodes.renderNodes.set("width", width);
    nodes.groupNode.select("ticks").set("width", Math.max(1, 2 * width));
  }

  static handleTicksVisible(nodes: HandlerNodes, handledProps: HandledProps) {
    const { groupNode } = nodes;
    const { ticksVisible } = handledProps;
    groupNode.select(".ticks").set("visible", ticksVisible);
  }

  static handleLabel(nodes: HandlerNodes, handledProps: HandledProps) {
    nodes.groupNode.select(".label text").set("data", [handledProps.label]);
  }

  // fork: size of the axis title (tick labels keep their own size)
  static handleLabelSize(nodes: HandlerNodes, handledProps: HandledProps) {
    const { labelSize } = handledProps;
    validateReal(labelSize);
    nodes.groupNode.select(".label > label").set("size", Math.max(1, labelSize));
  }

  static handleScale(nodes: HandlerNodes, handledProps: HandledProps) {
    const { scale, axis } = handledProps;
    validateReal(scale);
    const cartesian = Axis.getCartesian(nodes.renderNodes);
    const scaleCopy = { ...cartesian.props.scale };
    scaleCopy[axis] = scale;
    cartesian.set("scale", scaleCopy);
  }

  static handleAxis(nodes: HandlerNodes, handledProps: HandledProps) {
    const { axis } = handledProps;
    nodes.renderNodes.set("axis", axis);
    nodes.groupNode.select("scale").set("axis", axis);
    if (axis === "z") {
      nodes.groupNode.select(".ticks > label").set("offset", [20, 0, 0]);
    }
  }

  static handleMin(nodes: HandlerNodes, handledProps: HandledProps) {
    const { min, axis } = handledProps;
    validateReal(min);
    const cartesian = Axis.getCartesian(nodes.renderNodes);
    Axis.setAxisEnd(cartesian, axis, min, 0);
  }

  static handleMax(nodes: HandlerNodes, handledProps: HandledProps) {
    const { max, axis } = handledProps;
    validateReal(max);
    const cartesian = Axis.getCartesian(nodes.renderNodes);
    Axis.setAxisEnd(cartesian, axis, max, 1);

    const labelPosition = vec3ToArray({ [axis]: max });
    nodes.groupNode.select(".label > array").set("data", [labelPosition]);
  }

  static copyCartesianRange(cartesian: MathBoxNode): Array<Array<number>> {
    const range = cartesian.props.range; // this is a THREE.vec4 object
    return [
      [range[0].x, range[0].y],
      [range[1].x, range[1].y],
      [range[2].x, range[2].y],
    ];
  }

  static axisMap = { x: 0, y: 1, z: 2 };
  static setAxisEnd(
    cartesian: MathBoxNode,
    axis: "x" | "y" | "z",
    value: number,
    endIndex: 0 | 1
  ) {
    const cartesianRange = Axis.copyCartesianRange(cartesian);
    const axisIndex = Axis.axisMap[axis];
    cartesianRange[axisIndex][endIndex] = value;
    cartesian.set("range", cartesianRange);
  }

  static getCartesian(axisNode: MathBoxNode) {
    let currentNode = axisNode[0];
    while (currentNode.type !== "cartesian") {
      currentNode = currentNode.parent;
      if (currentNode.type === "root") {
        throw Error("Node type 'axis' should have 'cartesian' as an ancestor.");
      }
    }
    return currentNode;
  }

  mathboxRender = (parent) => {
    const node = parent.group({ classes: ["axis"] });
    node.axis().scale({
      divide: 10,
      nice: true,
      zero: false,
    });

    node
      .group({ classes: ["ticks"] })
      .ticks({ width: 2 })
      .format({ digits: 2 })
      .label({ classes: ["tick-labels"] });

    node
      .group({ classes: ["label"] })
      .array({ channels: 3, live: false })
      .text({ weight: "bold" })
      .label({ offset: [0, 40, 0] });

    return node;
  };
}

export class Grid extends AbstractMBC implements MathBoxComponent {
  dataNodeNames = null;
  renderNodeNames = ["grid"];
  handlers = {
    ...universalHandlers,
    axes: Grid.handleAxes,
    width: Grid.handleWidth,
    divisions: Grid.handleDivisions,
    snap: Grid.handleSnap,
  };

  static handleAxes = makeSetProperty("axes");
  static handleWidth = makeSetProperty("width");
  static handleDivisions(nodes: HandlerNodes, handledProps: HandledProps) {
    const divisions = handledProps.divisions;
    validateVector(divisions, 2);
    nodes.renderNodes.set({
      divideX: divisions[0],
      divideY: divisions[1],
    });
  }
  static handleSnap(nodes: HandlerNodes, handledProps: HandledProps) {
    nodes.renderNodes.set({
      niceX: handledProps.snap,
      niceY: handledProps.snap,
    });
  }

  mathboxRender = (parent) => {
    const node = parent.group();
    node.grid();
    return node;
  };
}

export class Point extends AbstractMBC implements MathBoxComponent {
  dataNodeNames = ["array"];
  renderNodeNames = ["point"];
  handlers = {
    ...universalHandlers,
    color: handleColorWithLabel,
    label: makeHandleLabel(0),
    labelVisible: handleLabelVisible,
    labelSize: handleLabelSize,
    size: makeSetProperty("size"),
    coords: Point.handleCoords,
  };

  static handleCoords(nodes: HandlerNodes, handledProps: HandledProps) {
    const coords = handledProps.coords;
    const data =
      coords instanceof Array && coords[0] instanceof Number
        ? [coords]
        : coords;
    nodes.dataNodes.set("data", data);
  }

  mathboxRender = (parent) => {
    const node = parent.group({ classes: ["point"] });
    node
      .array({ items: 1, channels: 3 })
      .point()
      .format({ classes: ["label"], weight: "bold" })
      .label({ classes: ["label"], offset: [0, 40, 0] });

    return node;
  };
}

export class Line extends AbstractMBC implements MathBoxComponent {
  dataNodeNames = ["array"];
  renderNodeNames = ["line"];
  handlers = {
    ...universalHandlers,
    ...lineLikeHandlers,
    color: handleColorWithLabel,
    label: makeHandleLabel(1),
    labelVisible: handleLabelVisible,
    labelSize: handleLabelSize,
    coords: Line.handleCoords,
  };

  static handleCoords(nodes: HandlerNodes, handledProps: any) {
    // fork: [[p,q], [r,s], ...] draws separate polylines of equal length
    const { coords } = handledProps;
    const isList = Array.isArray(coords?.[0]?.[0]);
    const data = isList
      ? coords[0].map((_, i) => coords.map((line) => line[i]))
      : coords;
    nodes.dataNodes.set("items", isList ? coords.length : 1);
    nodes.dataNodes.set("data", data);
  }

  mathboxRender = (parent) => {
    const node = parent.group({ classes: ["line"] });
    node
      .array({ items: 1, channels: 3 })
      .line()
      .format({ classes: ["label"], weight: "bold" })
      .label({ classes: ["label"], offset: [0, 40, 0] });

    return node;
  };
}

export class Vector extends AbstractMBC implements MathBoxComponent {
  dataNodeNames = ["array"];
  renderNodeNames = ["line"];
  handlers = {
    ...universalHandlers,
    ...lineLikeHandlers,
    color: handleColorWithLabel,
    label: makeHandleLabel(1),
    labelVisible: handleLabelVisible,
    labelSize: handleLabelSize,
    components: Vector.handleComponents,
    tail: Vector.handleTail,
  };

  static handleTail(nodes: HandlerNodes, handledProps: HandledProps) {
    const { tail, components } = handledProps;
    validateVector(tail, 3); // throws error if tail invalid

    // If head is valid, finish updating. If head is not valid:
    //    1. don't update, but...
    //    2. do not throw error. it's not the tail's fault!
    if (isVector(components, 3)) {
      Vector.updateData(nodes, handledProps);
    }
  }

  static handleComponents(nodes: HandlerNodes, handledProps: HandledProps) {
    const { tail, components } = handledProps;
    validateVector(components, 3);
    if (isVector(tail, 3)) {
      Vector.updateData(nodes, handledProps);
    }
  }

  static updateData(nodes: HandlerNodes, handledProps: HandledProps) {
    const { tail, components } = handledProps;
    const head = math.add(tail, components);
    nodes.dataNodes.set("data", [tail, head]);
  }

  mathboxRender = (parent) => {
    const node = parent.group({ classes: ["vector"] });
    node
      .array({ items: 1, channels: 3 })
      .line()
      .format({ classes: ["label"], weight: "bold" })
      .label({ classes: ["label"], offset: [0, 40, 0] });

    return node;
  };
}

export class ParametricCurve extends AbstractMBC implements MathBoxComponent {
  dataNodeNames = ["interval"];
  renderNodeNames = ["line"];
  handlers = {
    ...universalHandlers,
    ...lineLikeHandlers,
    range: ParametricCurve.handleRange,
    expr: ParametricCurve.handleExpr,
    samples: ParametricCurve.handleSamples,
  };

  static handleRange(nodes: HandlerNodes, handledProps: HandledProps) {
    const { range } = handledProps;
    validateVector(range, 2);
    const cartesian = nodes.groupNode.select("cartesian");
    cartesian.set("range", [range, [0, 1]]);

    ParametricCurve.forceUpdate(nodes, handledProps);
  }

  static handleExpr(nodes: HandlerNodes, handledProps: HandledProps) {
    const { expr } = handledProps;
    validateFunctionSignature(expr, 1, 3);
    nodes.dataNodes.set("expr", (emit, t) => {
      return emit(...expr(t));
    });
  }

  static handleSamples(nodes: HandlerNodes, handledProps: HandledProps) {
    const { samples } = handledProps;
    validateReal(samples);
    nodes.dataNodes.set("width", samples);
  }

  // This method is a hacky way to force the interval data primitive to update.
  static forceUpdate(nodes: HandlerNodes, handledProps: HandledProps) {
    try {
      ParametricCurve.handleExpr(nodes, handledProps);
    } catch (err) {
      // don't do anything with the error; it should have been caught when
      // handleExpr was called directly.
    }
  }

  mathboxRender = (parent) => {
    // NOTE: Updating an <interval>'s range does not work. However, it does work
    // to make interval a child of its own <cartesian>, inherit range from
    // \cartesian, and update <cartesian>'s range. See
    // https://groups.google.com/forum/?fromgroups#!topic/mathbox/zLX6WJjTDZk

    const group = parent.group();
    const data = group.cartesian().interval({
      channels: 3,
      axis: 1,
      live: false,
    });

    group.line({
      points: data,
    });

    return group;
  };
}

type SurfaceRange = [number, number] | ((number) => [number, number]);
type TrueParamsFunc = (unitU: number, unitV: number) => [number, number];
type ParametricSurfaceFunc = (number, number) => [number, number, number];

// fork: surfaces with a partial domain are drawn as a mesh clipped at the domain boundary
const CLIP_COLS = 256;
function buildClipped(point, nu, nv, gu, gv) {
  // every point that was evaluated is remembered by the identity of its [u, v] array,
  // so the vertices of the triangles are not evaluated a second time (and a third...)
  const cache = new Map();
  const ok = (a) => {
    const xyz = point(a[0], a[1]);
    cache.set(a, xyz);
    return xyz.every((c) => Number.isFinite(c));
  };
  const edge = (inside, outside) => {
    let a = inside, b = outside;
    for (let n = 0; n < 20; n++) {
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (ok(m)) a = m; else b = m;
    }
    return a;
  };
  const grid = [];
  let partial = false;
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const uv = [i / (nu - 1), j / (nv - 1)];
      const good = ok(uv);
      if (!good) partial = true;
      grid.push({ uv, good });
    }
  }
  if (!partial) return null;
  const tris = [];
  const clip = (t) => {
    const poly = [];
    t.forEach((p, k) => {
      const q = t[(k + 1) % 3];
      if (p.good) poly.push(p.uv);
      if (p.good !== q.good) poly.push(p.good ? edge(p.uv, q.uv) : edge(q.uv, p.uv));
    });
    for (let k = 2; k < poly.length; k++) tris.push(poly[0], poly[k - 1], poly[k]);
  };
  for (let j = 0; j + 1 < nv; j++) {
    for (let i = 0; i + 1 < nu; i++) {
      const c = j * nu + i;
      clip([grid[c], grid[c + 1], grid[c + nu + 1]]);
      clip([grid[c], grid[c + nu + 1], grid[c + nu]]);
    }
  }
  const segs = [];
  const polyline = (at, steps) => {
    for (let s = 0; s < steps; s++) {
      let a = at(s / steps), b = at((s + 1) / steps);
      const ga = ok(a), gb = ok(b);
      if (!ga && !gb) continue;
      if (!ga) a = edge(b, a);
      if (!gb) b = edge(a, b);
      segs.push(a, b);
    }
  };
  for (let k = 0; k < gv; k++) polyline((u) => [u, k / Math.max(1, gv - 1)], nu - 1);
  for (let k = 0; k < gu; k++) polyline((v) => [k / Math.max(1, gu - 1), v], nv - 1);
  return { tris, segs, cache };
}

// fork: syncClipped is called after every property handler, i.e. ~15 times in a row when an
// object is created, and each call used to re-sample the whole surface. What it computes depends
// only on the properties listed in clipKey, so the heavy part runs only when one of them changes.
const clipState = new WeakMap();
const sameValue = (a, b) =>
  a === b ||
  (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => sameValue(v, b[i])));

function syncClipped(Cls, groupNode, root, props) {
  const { expr, rangeU, rangeV, color, colorExpr, uSamples, vSamples } = props;
  if (!Cls.isExprValid(expr) || !ParametricSurface.isRangeValid(rangeU, rangeV)) return;
  const colorRanges = colorMaps[color]
    ? JSON.stringify(Axis.copyCartesianRange(root.select("cartesian")[0]))
    : null;
  const clipKey = [expr, rangeU, rangeV, color, colorExpr, uSamples, vSamples,
    props.gridU, props.gridV, props.opacity, props.zOrder, colorRanges];
  let state = clipState.get(groupNode);
  if (!state || !state.key.every((v, i) => sameValue(v, clipKey[i]))) {
    state = { key: clipKey, ...computeClipped(Cls, groupNode, root, props) };
    clipState.set(groupNode, state);
  }
  // cheap part: other handlers may have changed visibility in the meantime
  const { full, hasSegs } = state;
  const shown = props.visible !== false;
  groupNode.select("surface").set("visible", full && shown);
  setIfAny(groupNode.select(".gridU line, .gridV line"), "visible", full && shown);
  const clipGroup = groupNode.select(".clip");
  if (clipGroup.length) {
    clipGroup.select("strip").set("visible", !full && shown);
    clipGroup.select("line").set("visible", !full && shown && hasSegs);
  }
}

// fork: grid lines and the clipped mesh are separate MathBox objects, and every object costs a
// compiled shader program at start-up (hidden ones too). They are created only when they are needed.
const setIfAny = (selection, ...args) => { if (selection.length) selection.set(...args); };

function styleGridLines(lines, p) {
  if (!lines.length) return;
  if (isReal(p.gridOpacity)) lines.set("opacity", p.gridOpacity);
  if (isReal(p.gridWidth)) lines.set("width", p.gridWidth);
  if (isReal(p.zOrder)) lines.set("zOrder", p.zOrder + 0.001);
  if (typeof p.color === "string") {
    try {
      lines.set("color", colorMaps.hasOwnProperty(p.color) ? "gray" : lighten(p.color, -0.75));
    } catch (err) { /* an invalid colour is reported by the colour handler */ }
  }
}

function ensureClipGroup(groupNode, props) {
  let clip = groupNode.select(".clip");
  if (clip.length) return clip;
  clip = groupNode.group({ classes: ["clip"] });
  const tris = clip.matrix({ classes: ["tris"], channels: 3, items: 3, width: CLIP_COLS, height: 1, live: false });
  const cols = clip.matrix({ classes: ["cols"], channels: 4, items: 3, width: CLIP_COLS, height: 1, live: false });
  clip.strip({ points: tris, colors: cols, color: "#FFFFFF", visible: false });
  clip.matrix({ classes: ["segs"], channels: 3, width: 2, height: 1, live: false })
    .line({ zBias: 5, visible: false });
  clip = groupNode.select(".clip");
  styleGridLines(clip.select("line"), props);
  return clip;
}

function computeClipped(Cls, groupNode, root, props) {
  const { expr, rangeU, rangeV, color, colorExpr, uSamples, vSamples } = props;
  const params = ParametricSurface.getTrueParamsFunc(rangeU, rangeV);
  const surf = Cls.transformExpr(expr);
  const point = (u, v) => surf(...params(u, v));
  const mesh = buildClipped(point, uSamples, vSamples, props.gridU, props.gridV);
  const full = !mesh;
  if (full) return { full, hasSegs: false };
  const clipGroup = ensureClipGroup(groupNode, props);

  const xyzOf = (uv) => mesh.cache.get(uv) || point(...uv);
  let rgba;
  if (colorMaps[color] && hasFunctionSignature(colorExpr, 5, 1)) {
    const ranges = Axis.copyCartesianRange(root.select("cartesian")[0]);
    rgba = (uv) => {
      const xyz = xyzOf(uv);
      const unit = xyz.map((c, i) => scaleToUnit(c, ranges[i][0], ranges[i][1]));
      return colorMaps[color].func(colorExpr(...unit, ...params(uv[0], uv[1])));
    };
  } else {
    const c = new Color(colorMaps[color] ? "#3498db" : color);
    rgba = () => [c.r, c.g, c.b, 1];
  }
  const height = Math.max(1, Math.ceil(mesh.tris.length / 3 / CLIP_COLS));
  const P = new Float32Array(CLIP_COLS * height * 9);
  const C = new Float32Array(CLIP_COLS * height * 12);
  mesh.tris.forEach((uv, n) => {
    P.set(xyzOf(uv), 3 * n);
    C.set(rgba(uv), 4 * n);
  });
  clipGroup.select("matrix.tris").set({ data: P, width: CLIP_COLS, height });
  clipGroup.select("matrix.cols").set({ data: C, width: CLIP_COLS, height });
  clipGroup.select("strip").set({ opacity: props.opacity, zOrder: props.zOrder });
  if (mesh.segs.length) {
    const n = mesh.segs.length / 2;
    const L = new Float32Array(n * 6);
    mesh.segs.forEach((uv, k) => L.set(xyzOf(uv), 3 * k));
    clipGroup.select("matrix.segs").set({ data: L, width: 2, height: n });
  }
  return { full, hasSegs: mesh.segs.length > 0 };
}

export class ParametricSurface extends AbstractMBC implements MathBoxComponent {
  dataNodeNames = ["area.data"];
  renderNodeNames = ["surface"];
  handlers: Handlers;

  constructor(props: Props) {
    super(props);

    this.handlers = {
      ...universalHandlers,
      ...surfaceHandlers,
      zOrder: ParametricSurface.handleZOrder,
      color: this.handleColor,
      colorExpr: this.handleColorExpr,
      expr: this.handleExpr,
      rangeU: this.handleRange,
      rangeV: this.handleRange,
      uSamples: ParametricSurface.handleUSamples,
      vSamples: ParametricSurface.handleVSamples,
      // gridColor
      gridWidth: ParametricSurface.handleGridWidth,
      gridOpacity: ParametricSurface.handleGridOpacity,
      gridU: ParametricSurface.handleGridU,
      gridV: ParametricSurface.handleGridV,
    };
    Object.keys(this.handlers).forEach((key) => {
      const handler = this.handlers[key];
      this.handlers[key] = (nodes, handledProps, handlers) => {
        const result = handler(nodes, handledProps, handlers);
        syncClipped(this.constructor, nodes.groupNode, nodes.root, handledProps);
        return result;
      };
    });
  }

  static handleZOrder(nodes: HandlerNodes, handledProps: HandledProps) {
    const { zOrder } = handledProps;
    const { groupNode } = nodes;
    groupNode.select("surface").set({ zOrder });
    // Make sure to draw gridlines after the surface
    setIfAny(groupNode.select("line"), { zOrder: zOrder + 0.001 });
  }

  static handleGridOpacity(nodes: HandlerNodes, handledProps: HandledProps) {
    const { gridOpacity } = handledProps;
    const { groupNode } = nodes;
    validateReal(gridOpacity);
    setIfAny(groupNode.select("line"), "opacity", gridOpacity);
  }

  static handleGridWidth(nodes: HandlerNodes, handledProps: HandledProps) {
    const { gridWidth } = handledProps;
    const { groupNode } = nodes;
    validateReal(gridWidth);
    setIfAny(groupNode.select("line"), "width", gridWidth);
  }

  static handleGridU(nodes: HandlerNodes, handledProps: HandledProps) {
    const { gridU } = handledProps;
    validateReal(gridU);
    ParametricSurface.syncGrid(nodes.groupNode, "gridU", "width", gridU, handledProps);
  }
  static handleGridV(nodes: HandlerNodes, handledProps: HandledProps) {
    const { gridV } = handledProps;
    validateReal(gridV);
    ParametricSurface.syncGrid(nodes.groupNode, "gridV", "height", gridV, handledProps);
  }

  // fork: the grid lines of one direction exist only while their number is > 0
  static syncGrid(groupNode, cls, prop, count, handledProps) {
    let grid = groupNode.select("." + cls);
    if (!(count > 0)) {
      if (grid.length) grid.remove();
      return;
    }
    if (!grid.length) {
      const data = groupNode.select("area.data");
      const g = groupNode.group({ classes: [cls] });
      if (cls === "gridV") {
        g.resample({ source: data }).line({ zBias: 5 });
      } else {
        g.resample({ source: data }).transpose({ order: "yx" }).line({ zBias: 5 });
      }
      grid = groupNode.select("." + cls);
      styleGridLines(grid.select("line"), handledProps);
    }
    grid.select("resample").set(prop, count);
  }

  static handleUSamples(
    nodes: HandlerNodes,
    handledProps: HandledProps,
    handlers: Handlers
  ) {
    const { groupNode } = nodes;
    const { uSamples } = handledProps;
    validateReal(uSamples);
    const area = groupNode.select("area");
    const colorsNode = groupNode.select(".colors");
    if (area.get("width") === null) {
      area.set("width", uSamples);
      colorsNode.set("width", uSamples);
    } else {
      ParametricSurface.rerender(nodes, handledProps, handlers);
    }
  }

  static handleVSamples(
    nodes: HandlerNodes,
    handledProps: HandledProps,
    handlers: Handlers
  ) {
    const { groupNode } = nodes;
    const { vSamples } = handledProps;
    validateReal(vSamples);
    const area = groupNode.select("area");
    const colorsNode = groupNode.select(".colors");
    if (area.get("height") === null) {
      area.set("height", vSamples);
      colorsNode.set("height", vSamples);
    } else {
      ParametricSurface.rerender(nodes, handledProps, handlers);
    }
  }

  handleColor = (nodes: HandlerNodes, handledProps: HandledProps) => {
    const { color } = handledProps;
    const { groupNode } = nodes;
    const lines = groupNode.select("line");
    const colorsNode = groupNode.select(".colors");
    // delegate to colorMap
    if (colorMaps.hasOwnProperty(color)) {
      this.handleColorExpr(nodes, handledProps);
      setIfAny(lines, "color", "gray");
      return;
    }

    const colorExpr = (emit) => {
      const { r, g, b } = new Color(color);
      emit(r, g, b, 1.0);
    };

    colorsNode.set("expr", colorExpr);

    const lineColor = lighten(color, -0.75);
    setIfAny(lines, "color", lineColor);
  };

  static updateColorExpr(
    nodes: HandlerNodes,
    handledProps: HandledProps,
    trueParamsFunc: TrueParamsFunc,
    transformedExpr: ParametricSurfaceFunc
  ) {
    // These should already have been validated
    const { color, colorExpr, uSamples, vSamples } = handledProps;

    const { root, groupNode } = nodes;
    const colorsArea = groupNode.select(".colors");
    const cartesian = root.select("cartesian")[0];

    const { func: valueToColor } = colorMaps[color];

    const [[xMin, xMax], [yMin, yMax], [zMin, zMax]] = Axis.copyCartesianRange(
      cartesian
    );

    const rgbaEmitter = (emit, u: number, v: number) => {
      const [trueU, trueV] = trueParamsFunc(u, v);
      const [x, y, z] = transformedExpr(trueU, trueV);
      const X = scaleToUnit(x, xMin, xMax);
      const Y = scaleToUnit(y, yMin, yMax);
      const Z = scaleToUnit(z, zMin, zMax);
      const frac = colorExpr(X, Y, Z, trueU, trueV);
      emit(...valueToColor(frac));
    };

    colorsArea.set({
      expr: rgbaEmitter,
      width: uSamples,
      height: vSamples,
    });
  }

  canUpdateColorExpr = (handledProps: HandledProps) => {
    const {
      colorExpr,
      color,
      expr,
      uSamples,
      vSamples,
      rangeU,
      rangeV,
    } = handledProps;
    if (!hasFunctionSignature(colorExpr, 5, 1)) {
      return false;
    }
    if (!colorMaps[color]) {
      return false;
    }
    if (!isReal(uSamples) || !isReal(vSamples)) {
      return false;
    }
    if (!this.constructor.isExprValid(expr)) {
      return false;
    }
    if (!ParametricSurface.isRangeValid(rangeU, rangeV)) {
      return false;
    }
    return true;
  };

  handleColorExpr = (nodes: HandlerNodes, handledProps: HandledProps) => {
    const { colorExpr, expr, rangeU, rangeV } = handledProps;
    validateFunctionSignature(colorExpr, 5, 1);
    if (!this.canUpdateColorExpr(handledProps)) {
      return;
    }

    const trueParamsFunc = ParametricSurface.getTrueParamsFunc(rangeU, rangeV);
    const transformedExpr = this.constructor.transformExpr(expr);
    ParametricSurface.updateColorExpr(
      nodes,
      handledProps,
      trueParamsFunc,
      transformedExpr
    );
  };

  // The next two handlers all perform validation, then delegate to updateExpr
  // Handlers are structured this way because range properties can be functions.
  handleRange = (nodes: HandlerNodes, handledProps: HandledProps) => {
    const { rangeU, rangeV, expr } = handledProps;
    const { dataNodes: area } = nodes;

    const isExprValid = this.constructor.isExprValid(expr);
    const isRangeValid = ParametricSurface.isRangeValid(rangeU, rangeV);

    if (!isRangeValid) {
      if (typeof rangeU === "function" && typeof rangeV === "function") {
        throw new Error(
          "Either the u-range can depend on v, OR the v-range can dependent on u, but NOT both."
        );
      } else {
        throw new Error(`Parameter ranges must be 2-component arrays.`);
      }
    }
    if (!isExprValid) {
      return;
    }

    const trueParamsFunc = ParametricSurface.getTrueParamsFunc(rangeU, rangeV);
    const transformedExpr = this.constructor.transformExpr(expr);
    ParametricSurface.updateExpr(area, trueParamsFunc, transformedExpr);

    if (!this.canUpdateColorExpr(handledProps)) {
      return;
    }
    ParametricSurface.updateColorExpr(
      nodes,
      handledProps,
      trueParamsFunc,
      transformedExpr
    );

    // If handleRange finishes, then both rangeU and rangeV are valid.
    // (i.e., have null error)
    // We announce this manually because range validation is correlated:
    // updating rangeU can validate a previously invalid rangeV value
    return { rangeU: null, rangeV: null };
  };

  static isRangeValid(rangeU: mixed, rangeV: mixed) {
    if (isVector(rangeU, 2) && isVector(rangeV, 2)) {
      return true;
    } else if (hasFunctionSignature(rangeU, 1, 2) && isVector(rangeV, 2)) {
      return true;
    } else if (isVector(rangeU, 2) && hasFunctionSignature(rangeV, 1, 2)) {
      return true;
    } else {
      return false;
    }
  }

  // Inheriting classes override the next three method to transform scalar
  // functions in rectangular and polar coordinates into parametric surfaces
  static isExprValid(expr: mixed) {
    return hasFunctionSignature(expr, 2, 3);
  }
  static validateExpr(expr: mixed) {
    validateFunctionSignature(expr, 2, 3);
  }
  static transformExpr(
    expr: mixed
  ): (number, number) => [number, number, number] {
    // $FlowFixMe previous line will throw if invalid type
    return expr;
  }

  handleExpr = (nodes: HandlerNodes, handledProps: HandledProps) => {
    const { expr, rangeU, rangeV } = handledProps;
    this.constructor.validateExpr(expr);
    const { dataNodes: area } = nodes;

    const isRangeValid = ParametricSurface.isRangeValid(rangeU, rangeV);

    // Already know expr is valid
    if (!isRangeValid) {
      return;
    }

    const trueParamsFunc = ParametricSurface.getTrueParamsFunc(rangeU, rangeV);
    const transformedExpr = this.constructor.transformExpr(expr);
    ParametricSurface.updateExpr(area, trueParamsFunc, transformedExpr);
    if (!this.canUpdateColorExpr(handledProps)) {
      return;
    }
    ParametricSurface.updateColorExpr(
      nodes,
      handledProps,
      trueParamsFunc,
      transformedExpr
    );
  };

  static getTrueParamsFunc(
    rangeU: SurfaceRange,
    rangeV: SurfaceRange
  ): TrueParamsFunc {
    if (Array.isArray(rangeU) && Array.isArray(rangeV)) {
      return (u: number, v: number) => {
        const du = rangeU;
        const dv = rangeV;
        const trueU = du[0] + u * (du[1] - du[0]);
        const trueV = dv[0] + v * (dv[1] - dv[0]);
        return [trueU, trueV];
      };
    } else if (Array.isArray(rangeU) && typeof rangeV === "function") {
      return (u: number, v: number) => {
        const du = rangeU;
        const trueU = du[0] + u * (du[1] - du[0]);
        // $FlowFixMe
        const dv = rangeV(trueU);
        const trueV = dv[0] + v * (dv[1] - dv[0]);
        return [trueU, trueV];
      };
    } else if (Array.isArray(rangeV) && typeof rangeU === "function") {
      return (u: number, v: number) => {
        const dv = rangeV;
        const trueV = dv[0] + v * (dv[1] - dv[0]);
        // $FlowFixMe
        const du = rangeU(trueV);
        const trueU = du[0] + u * (du[1] - du[0]);
        return [trueU, trueV];
      };
    } else {
      throw new Error(`Expected rangeV and rangeU to be (1) array, array (2)
                       array, function, or (3) function, array. Instead, found
                       ${typeof rangeU} and ${typeof rangeV}`);
    }
  }

  // assumes rangeU, rangeV, expr all validated
  // expr type is mixed because it's different for inheriting classes
  static updateExpr(
    area: MathBoxNode,
    trueParmasFunc: TrueParamsFunc,
    transformedExpr: (number, number) => [number, number, number]
  ) {
    area.set("expr", (emit, u, v) => {
      const [trueU, trueV] = trueParmasFunc(u, v);
      const [x, y, z] = transformedExpr(trueU, trueV);
      emit(x, y, z);
    });
  }

  mathboxRender = (parent) => {
    const group = parent.group();

    return ParametricSurface.renderParametricSurface(group);
  };

  static renderParametricSurface(group: MathBoxNode) {
    const data = group.area({
      classes: ["data"],
      channels: 3,
      axes: [1, 2],
      live: false,
      rangeX: [0, 1],
      rangeY: [0, 1],
    });

    const colors = group.area({
      classes: ["colors"],
      channels: 4,
      items: 1,
      axes: [1, 2],
      live: false,
      rangeX: [0, 1],
      rangeY: [0, 1],
      width: 2,
      height: 2,
    });

    group.surface({
      points: data,
      colors: colors,
      color: "#FFFFFF",
    });
    // gridU / gridV / clip are added on demand (see handleGridU, ensureClipGroup)

    return group;
  }

  static rerender(
    nodes: HandlerNodes,
    handledProps: HandledProps,
    handlers: Handlers
  ) {
    const { groupNode, root } = nodes;
    groupNode.select("area, surface, .gridU, .gridV, .clip").remove();
    clipState.delete(groupNode);
    ParametricSurface.renderParametricSurface(groupNode);
    const newNodes = {
      groupNode,
      root,
      dataNodes: groupNode.select("area.data"),
      renderNodes: groupNode.select("surface"),
    };
    Object.keys(handlers).forEach((key) => {
      handlers[key](newNodes, handledProps, handlers);
    });
  }
}

export class ExplicitSurface extends ParametricSurface
  implements MathBoxComponent {
  static isExprValid(expr: mixed) {
    return hasFunctionSignature(expr, 2, 1);
  }
  static validateExpr(expr: mixed) {
    validateFunctionSignature(expr, 2, 1);
  }
  static transformExpr(
    expr: mixed
  ): (number, number) => [number, number, number] {
    // $FlowFixMe previous line will throw if invalid type
    return (u, v) => [u, v, expr(u, v)];
  }
}

export class ExplicitSurfacePolar extends ParametricSurface
  implements MathBoxComponent {
  static isExprValid(expr: mixed) {
    return hasFunctionSignature(expr, 2, 1);
  }
  static validateExpr(expr: mixed) {
    validateFunctionSignature(expr, 2, 1);
  }
  static transformExpr(
    expr: mixed
  ): (number, number) => [number, number, number] {
    // $FlowFixMe previous line will throw if invalid type
    return (u, v) => [u * Math.cos(v), u * Math.sin(v), expr(u, v)];
  }
}

/* ---- fork: implicit surfaces ---- */
export const ImplicitSurface = (function () {
  var CORNERS = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 0, 1],
    [0, 0, 1],
    [0, 1, 0],
    [1, 1, 0],
    [1, 1, 1],
    [0, 1, 1],
  ];
  var EDGES = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
  var MAX_TRIANGLES = 800000,
    MAX_SAMPLES = 120,
    TRI_COLS = 512,
    SEG_LAYERS = 256,
    MAX_SEG_ROWS = 4096;

  /* Marching cubes: field sampled ONCE on the (N+1)^3 grid, vertices shared between triangles. */
  function marchingCubesIndexed(fn, rx, ry, rz, N) {
    var xa = rx[0],
      xb = rx[1],
      ya = ry[0],
      yb = ry[1],
      za = rz[0],
      zb = rz[1];
    var n1 = N + 1,
      hx = (xb - xa) / N,
      hy = (yb - ya) / N,
      hz = (zb - za) / N;
    var vals = new Float64Array(n1 * n1 * n1);
    for (var i = 0; i < n1; i++) {
      var px = xa + i * hx;
      for (var j = 0; j < n1; j++) {
        var py = ya + j * hy;
        for (var k = 0; k < n1; k++) {
          vals[(i * n1 + j) * n1 + k] = fn(px, py, za + k * hz);
        }
      }
    }
    var P = [],
      T = [],
      edgeMap = new Map(),
      M = n1 * n1 * n1,
      gid = new Array(8),
      val = new Array(8);
    for (var i = 0; i < N; i++)
      for (var j = 0; j < N; j++)
        for (var k = 0; k < N; k++) {
          var index = 0;
          for (var c = 0; c < 8; c++) {
            var oc = CORNERS[c];
            var g = ((i + oc[0]) * n1 + (j + oc[1])) * n1 + (k + oc[2]);
            gid[c] = g;
            val[c] = vals[g];
            if (val[c] > 0) index |= 1 << c;
          }
          if (index === 0 || index === 255) continue;
          var cases = triangleTable[index];
          for (var q = 0; q < cases.length; q++) {
            for (var w = 0; w < 3; w++) {
              var ed = EDGES[cases[q][w]],
                ca = ed[0],
                cb = ed[1],
                ga = gid[ca],
                gb = gid[cb];
              var key = ga < gb ? ga * M + gb : gb * M + ga;
              var vi = edgeMap.get(key);
              if (vi === undefined) {
                var va = val[ca],
                  vb = val[cb],
                  s = (0 - va) / (vb - va);
                if (!isFinite(s)) s = 0.5;
                var oa = CORNERS[ca],
                  ob = CORNERS[cb];
                vi = P.length / 3;
                P.push(
                  xa + (i + oa[0] * (1 - s) + ob[0] * s) * hx,
                  ya + (j + oa[1] * (1 - s) + ob[1] * s) * hy,
                  za + (k + oa[2] * (1 - s) + ob[2] * s) * hz,
                );
                edgeMap.set(key, vi);
              }
              T.push(vi);
            }
          }
        }
    return {
      P: P,
      T: T,
    };
  }

  /* Newton projection onto the true surface f=0 along the gradient. Points lying in a
  box face stay in that face (gradient component along that axis is dropped). */
  function makeProjector(fn, rx, ry, rz, hs, newtonSteps) {
    var lo = [rx[0], ry[0], rz[0]],
      hi = [rx[1], ry[1], rz[1]];
    var eps = 1e-9 * Math.max(rx[1] - rx[0], ry[1] - ry[0], rz[1] - rz[0]);
    var d = 1e-4 * Math.min(hs[0], hs[1], hs[2]);
    var maxMove = 0.5 * Math.max(hs[0], hs[1], hs[2]);
    function onFace(v, c) {
      return Math.abs(v - lo[c]) < eps || Math.abs(v - hi[c]) < eps;
    }
    function project(p, fixed) {
      for (var s = 0; s < newtonSteps; s++) {
        var f0 = fn(p[0], p[1], p[2]);
        if (!isFinite(f0)) break;
        var g = [
          fixed[0] ? 0 : (fn(p[0] + d, p[1], p[2]) - f0) / d,
          fixed[1] ? 0 : (fn(p[0], p[1] + d, p[2]) - f0) / d,
          fixed[2] ? 0 : (fn(p[0], p[1], p[2] + d) - f0) / d,
        ];
        var g2 = g[0] * g[0] + g[1] * g[1] + g[2] * g[2];
        if (!isFinite(g2) || g2 < 1e-24) break;
        if (Math.abs(f0) / Math.sqrt(g2) > maxMove)
          break; /* singular point / other sheet */
        var kk = f0 / g2;
        p[0] -= kk * g[0];
        p[1] -= kk * g[1];
        p[2] -= kk * g[2];
      }
    }
    return {
      project: project,
      onFace: onFace,
    };
  }
  function projectVertices(mesh, fn, rx, ry, rz, hs, newtonSteps) {
    if (newtonSteps === undefined) newtonSteps = 2;
    var pr = makeProjector(fn, rx, ry, rz, hs, newtonSteps);
    var P = mesh.P.slice();
    for (var i = 0; i < P.length; i += 3) {
      var p = [P[i], P[i + 1], P[i + 2]];
      pr.project(p, [
        pr.onFace(p[0], 0),
        pr.onFace(p[1], 1),
        pr.onFace(p[2], 2),
      ]);
      P[i] = p[0];
      P[i + 1] = p[1];
      P[i + 2] = p[2];
    }
    return {
      P: P,
      T: mesh.T,
    };
  }

  /* One level of midpoint subdivision (1 triangle -> 4); new vertices are projected onto f=0. */
  function refineOnce(mesh, fn, rx, ry, rz, hs, newtonSteps) {
    if (newtonSteps === undefined) newtonSteps = 2;
    var T = mesh.T,
      P = mesh.P.slice();
    var pr = makeProjector(fn, rx, ry, rz, hs, newtonSteps);
    var mid = new Map(),
      nv = P.length / 3;
    function midpoint(a, b) {
      var key = a < b ? a * nv + b : b * nv + a;
      var m = mid.get(key);
      if (m !== undefined) return m;
      var p = [
        (P[3 * a] + P[3 * b]) / 2,
        (P[3 * a + 1] + P[3 * b + 1]) / 2,
        (P[3 * a + 2] + P[3 * b + 2]) / 2,
      ];
      var fixed = [0, 1, 2].map(function (c) {
        var same =
          P[3 * a + c] === P[3 * b + c] ||
          Math.abs(P[3 * a + c] - P[3 * b + c]) < 1e-12;
        return same && pr.onFace(P[3 * a + c], c);
      });
      pr.project(p, fixed);
      m = P.length / 3;
      P.push(p[0], p[1], p[2]);
      mid.set(key, m);
      return m;
    }
    var newT = [];
    for (var t0 = 0; t0 < T.length; t0 += 3) {
      var a = T[t0],
        b = T[t0 + 1],
        c = T[t0 + 2];
      var ab = midpoint(a, b),
        bc = midpoint(b, c),
        ca = midpoint(c, a);
      newT.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
    }
    return {
      P: P,
      T: newT,
    };
  }
  function buildImplicitMesh(fn, rx, ry, rz, N, levels) {
    if (!(N >= 1) || N > MAX_SAMPLES) {
      throw new Error("Samples must be between 1 and " + MAX_SAMPLES + ".");
    }
    var mesh = marchingCubesIndexed(fn, rx, ry, rz, N);
    var base = mesh.T.length / 3;
    if (base * Math.pow(4, levels) > MAX_TRIANGLES) {
      throw new Error(
        "Too many triangles (limit " +
          MAX_TRIANGLES +
          "). Decrease samples or smoothing.",
      );
    }
    var hs = [(rx[1] - rx[0]) / N, (ry[1] - ry[0]) / N, (rz[1] - rz[0]) / N];
    var cur = mesh;
    if (levels > 0) cur = projectVertices(cur, fn, rx, ry, rz, hs);
    for (var l = 0; l < levels; l++) cur = refineOnce(cur, fn, rx, ry, rz, hs);
    return cur;
  }

  /* Level curves: mesh ∩ planes x=c, y=c, z=c; counts[a] planes along axis a at lo+(k+0.5)*(hi-lo)/counts[a]. */
  function sliceMesh(mesh, ranges, counts) {
    var P = mesh.P,
      T = mesh.T,
      out = [];
    for (var axis = 0; axis < 3; axis++) {
      var n = Math.round(counts[axis]);
      if (!(n > 0)) continue;
      var lo = ranges[axis][0],
        step = (ranges[axis][1] - lo) / n;
      for (var t0 = 0; t0 < T.length; t0 += 3) {
        var ia = T[t0] * 3,
          ib = T[t0 + 1] * 3,
          ic = T[t0 + 2] * 3;
        var sa = P[ia + axis],
          sb = P[ib + axis],
          sc = P[ic + axis];
        var kMin = Math.max(
          0,
          Math.ceil((Math.min(sa, sb, sc) - lo) / step - 0.5),
        );
        var kMax = Math.min(
          n - 1,
          Math.floor((Math.max(sa, sb, sc) - lo) / step - 0.5),
        );
        for (var k = kMin; k <= kMax; k++) {
          var c = lo + (k + 0.5) * step,
            pts = [],
            idx = [ia, ib, ic];
          for (var e0 = 0; e0 < 3; e0++) {
            var p = idx[e0],
              q = idx[(e0 + 1) % 3];
            var dp = P[p + axis] - c,
              dq = P[q + axis] - c;
            if (dp < 0 !== dq < 0) {
              var s = dp / (dp - dq);
              pts.push(
                P[p] + s * (P[q] - P[p]),
                P[p + 1] + s * (P[q + 1] - P[p + 1]),
                P[p + 2] + s * (P[q + 2] - P[p + 2]),
              );
            }
          }
          if (pts.length === 6)
            out.push(pts[0], pts[1], pts[2], pts[3], pts[4], pts[5]);
        }
      }
    }
    return out;
  }

  /* Packing into 2D MathBox matrices (a 1D array is limited by MAX_TEXTURE_SIZE). */
  function packTriangles(mesh) {
    var P = mesh.P,
      T = mesh.T,
      n = T.length / 3;
    var height = Math.max(1, Math.ceil(n / TRI_COLS));
    var data = new Float32Array(
      TRI_COLS * height * 9,
    ); /* padding = degenerate triangles */
    for (var t0 = 0; t0 < n; t0++) {
      for (var w = 0; w < 3; w++) {
        var p = T[3 * t0 + w] * 3,
          o2 = t0 * 9 + w * 3;
        data[o2] = P[p];
        data[o2 + 1] = P[p + 1];
        data[o2 + 2] = P[p + 2];
      }
    }
    return {
      data: data,
      width: TRI_COLS,
      height: height,
      count: n,
    };
  }
  function packSegments(seg) {
    var n = seg.length / 6,
      K = SEG_LAYERS;
    var height = Math.max(1, Math.ceil(n / K));
    var data = new Float32Array(height * 2 * K * 3);
    var anchor = n > 0 ? [seg[0], seg[1], seg[2]] : [0, 0, 0];
    for (var j = 0; j < height * K; j++) {
      var r2 = Math.floor(j / K),
        k = j % K;
      for (var s = 0; s < 2; s++) {
        var o2 = ((r2 * 2 + s) * K + k) * 3;
        if (j < n) {
          data[o2] = seg[6 * j + 3 * s];
          data[o2 + 1] = seg[6 * j + 3 * s + 1];
          data[o2 + 2] = seg[6 * j + 3 * s + 2];
        } else {
          /* zero-length padding segment */
          data[o2] = anchor[0];
          data[o2 + 1] = anchor[1];
          data[o2 + 2] = anchor[2];
        }
      }
    }
    return {
      data: data,
      width: 2,
      height: height,
      count: n,
    };
  }

  /* Per-vertex RGBA (3 vertices per triangle, same layout as packTriangles). White when no color map. */
  function packColors(mesh, tri, p, root) {
    var out = new Float32Array(tri.width * tri.height * 12);
    var useMap =
      colorMaps.hasOwnProperty(p.color) &&
      hasFunctionSignature(p.colorExpr, 3, 1);
    if (!useMap) {
      out.fill(1);
      return out;
    }
    var cart;
    try {
      cart = Axis.copyCartesianRange(root.select("cartesian")[0]);
    } catch (err) {
      cart = [p.rangeX, p.rangeY, p.rangeZ];
    }
    var cm = colorMaps[p.color].func,
      f = p.colorExpr,
      P = mesh.P,
      T = mesh.T,
      nv = P.length / 3,
      vc = new Float32Array(nv * 4),
      v0;
    for (v0 = 0; v0 < nv; v0++) {
      var w0 = f(
        scaleToUnit(P[3 * v0], cart[0][0], cart[0][1]),
        scaleToUnit(P[3 * v0 + 1], cart[1][0], cart[1][1]),
        scaleToUnit(P[3 * v0 + 2], cart[2][0], cart[2][1]),
      );
      var c = cm(typeof w0 === "number" && isFinite(w0) ? w0 : 0);
      vc[4 * v0] = c[0];
      vc[4 * v0 + 1] = c[1];
      vc[4 * v0 + 2] = c[2];
      vc[4 * v0 + 3] = c[3] === undefined ? 1 : c[3];
    }
    for (var i = 0; i < T.length; i++) {
      var s4 = T[i] * 4,
        o4 = i * 4;
      out[o4] = vc[s4];
      out[o4 + 1] = vc[s4 + 1];
      out[o4 + 2] = vc[s4 + 2];
      out[o4 + 3] = vc[s4 + 3];
    }
    return out;
  }

  /* Per-vertex normals = grad f, mapped to the displayed (anisotropic) space: n_i ~ g_i*(hi_i-lo_i)/scale_i.
  Same idea as analytic normals for the equipotentials in the E-field simulator. Layout = packTriangles. */
  function packNormals(mesh, tri, fn, hs, cart, sc) {
    var P = mesh.P,
      T = mesh.T,
      nv = P.length / 3;
    var d = 1e-3 * Math.min(hs[0], hs[1], hs[2]);
    var k0 = (cart[0][1] - cart[0][0]) / sc[0],
      k1 = (cart[1][1] - cart[1][0]) / sc[1],
      k2 = (cart[2][1] - cart[2][0]) / sc[2];
    var vn = new Float32Array(nv * 3);
    for (var v = 0; v < nv; v++) {
      var x = P[3 * v],
        y = P[3 * v + 1],
        z = P[3 * v + 2];
      var gx = (fn(x + d, y, z) - fn(x - d, y, z)) * k0,
        gy = (fn(x, y + d, z) - fn(x, y - d, z)) * k1,
        gz = (fn(x, y, z + d) - fn(x, y, z - d)) * k2;
      var l = Math.sqrt(gx * gx + gy * gy + gz * gz);
      if (l > 0 && isFinite(l)) {
        vn[3 * v] = gx / l;
        vn[3 * v + 1] = gy / l;
        vn[3 * v + 2] = gz / l;
      }
    }
    var out = new Float32Array(tri.width * tri.height * 9);
    for (var i = 0; i < T.length; i++) {
      var s3 = T[i] * 3,
        o3 = i * 3;
      out[o3] = vn[s3];
      out[o3 + 1] = vn[s3 + 1];
      out[o3 + 2] = vn[s3 + 2];
    }
    return out;
  }
  function cartScale(root) {
    try {
      var s = root.select("cartesian")[0].props.scale;
      var a = [s.x, s.y, s.z];
      return a.map(function (q) {
        return isFinite(q) && q !== 0 ? q : 1;
      });
    } catch (err) {
      return [1, 1, 1];
    }
  }
  function canUpdate(p) {
    return (
      isVector(p.rangeX, 2) &&
      isVector(p.rangeY, 2) &&
      isVector(p.rangeZ, 2) &&
      hasFunctionSignature(p.lhs, 3, 1) &&
      hasFunctionSignature(p.rhs, 3, 1) &&
      isReal(p.samples) &&
      isReal(p.smooth) &&
      isReal(p.gridX) &&
      isReal(p.gridY) &&
      isReal(p.gridZ)
    );
  }
  return class extends AbstractMBC {
    constructor(e) {
      super(e);
      var r = this;
      r.dataNodeNames = ["matrix.tris"];
      r.renderNodeNames = ["strip"];
      r.meshCache = null;
      r.segCache = null;
      r.updateData = function (nodes, props) {
        if (!canUpdate(props)) return;
        var lhs = props.lhs,
          rhs = props.rhs,
          rangeX = props.rangeX,
          rangeY = props.rangeY,
          rangeZ = props.rangeZ;
        var dataNodes = nodes.dataNodes,
          groupNode = nodes.groupNode;
        var N = Math.round(props.samples);
        var levels = Math.min(3, Math.max(0, Math.round(props.smooth)));
        var key = JSON.stringify([rangeX, rangeY, rangeZ, N, levels]);
        var cache = r.meshCache,
          mesh,
          tri;
        if (
          cache &&
          cache.lhs === lhs &&
          cache.rhs === rhs &&
          cache.key === key
        ) {
          mesh = cache.mesh;
          tri = cache.tri;
        } else {
          var implicitFunc = function (px, py, pz) {
            return lhs(px, py, pz) - rhs(px, py, pz);
          };
          mesh = buildImplicitMesh(
            implicitFunc,
            rangeX,
            rangeY,
            rangeZ,
            N,
            levels,
          );
          tri = packTriangles(mesh);
          r.meshCache = {
            lhs: lhs,
            rhs: rhs,
            key: key,
            mesh: mesh,
            tri: tri,
          };
          r.segCache = null;
        }
        dataNodes.set({
          data: tri.data,
          width: tri.width,
          height: tri.height,
        });

        /* per-vertex colors (color map) */
        var colKey = [props.color, rangeX, rangeY, rangeZ].join("|");
        var cc = r.colCache,
          colData;
        if (
          cc &&
          cc.mesh === mesh &&
          cc.colorExpr === props.colorExpr &&
          cc.key === colKey
        ) {
          colData = cc.data;
        } else {
          colData = packColors(mesh, tri, props, nodes.root);
          r.colCache = {
            mesh: mesh,
            colorExpr: props.colorExpr,
            key: colKey,
            data: colData,
          };
        }
        groupNode.select("matrix.cols").set({
          data: colData,
          width: tri.width,
          height: tri.height,
        });

        /* per-vertex normals for smooth shading */
        var cartN;
        try {
          cartN = Axis.copyCartesianRange(
            nodes.root.select("cartesian")[0],
          );
        } catch (err) {
          cartN = [rangeX, rangeY, rangeZ];
        }
        var scN = cartScale(nodes.root);
        var nKey = JSON.stringify([cartN, scN]);
        var nc = r.normCache,
          normData;
        if (
          nc &&
          nc.mesh === mesh &&
          nc.lhs === lhs &&
          nc.rhs === rhs &&
          nc.key === nKey
        ) {
          normData = nc.data;
        } else {
          var fnN = function (px, py, pz) {
            return lhs(px, py, pz) - rhs(px, py, pz);
          };
          var hsN = [
            (rangeX[1] - rangeX[0]) / N,
            (rangeY[1] - rangeY[0]) / N,
            (rangeZ[1] - rangeZ[0]) / N,
          ];
          normData = packNormals(mesh, tri, fnN, hsN, cartN, scN);
          r.normCache = {
            mesh: mesh,
            lhs: lhs,
            rhs: rhs,
            key: nKey,
            data: normData,
          };
        }
        groupNode.select("matrix.norms").set({
          data: normData,
          width: tri.width,
          height: tri.height,
        });
        nodes.renderNodes.set(
          "color",
          colorMaps.hasOwnProperty(props.color) &&
            hasFunctionSignature(props.colorExpr, 3, 1)
            ? "#FFFFFF"
            : props.color,
        );

        /* level curves: planes x = const, y = const, z = const */
        var counts = [props.gridX, props.gridY, props.gridZ].map(function (c) {
          return Math.max(0, Math.min(64, Math.round(c)));
        });
        var segKey = JSON.stringify([counts, rangeX, rangeY, rangeZ]);
        var packed;
        if (
          r.segCache &&
          r.segCache.mesh === mesh &&
          r.segCache.key === segKey
        ) {
          packed = r.segCache.packed;
        } else {
          packed = packSegments(
            sliceMesh(mesh, [rangeX, rangeY, rangeZ], counts),
          );
          r.segCache = {
            mesh: mesh,
            key: segKey,
            packed: packed,
          };
        }
        var lineData = groupNode.select("matrix.lines");
        if (packed.height > MAX_SEG_ROWS) {
          lineData.set({
            data: new Float32Array(2 * SEG_LAYERS * 3),
            width: 2,
            height: 1,
          });
          groupNode.select("line").set("visible", false);
          throw new Error(
            "Too many grid line segments. Decrease the number of gridlines or smoothing.",
          );
        }
        lineData.set({
          data: packed.data,
          width: packed.width,
          height: packed.height,
        });
        groupNode.select("line").set("visible", packed.count > 0);
      };
      var update = r.updateData;
      var validated = function (name, validator) {
        return function (nodes, props) {
          validator(props[name]);
          update(nodes, props);
        };
      };
      var validatedFn = function (name) {
        return function (nodes, props) {
          validateFunctionSignature(props[name], 3, 1);
          update(nodes, props);
        };
      };
      var validatedRange = function (name) {
        return function (nodes, props) {
          validateVector(props[name], 2);
          update(nodes, props);
        };
      };
      r.handleColor = function (nodes, props) {
        var color = props.color;
        var lineColor = "#444444";
        if (colorMaps.hasOwnProperty(color)) lineColor = "gray";
        else
          try {
            lineColor = lighten(color, -0.75);
          } catch (err) {}
        nodes.groupNode.select("line").set("color", lineColor);
        update(nodes, props); /* sets strip color + per-vertex colors */
      };
      r.handlers = {
        ...universalHandlers,
        shaded: makeSetProperty("shaded"),
        zOrder: function (nodes, props) {
          var zOrder = props.zOrder;
          validateReal(zOrder);
          nodes.groupNode.select("strip").set({
            zOrder: zOrder,
          });
          /* draw level curves after the surface */
          nodes.groupNode.select("line").set({
            zOrder: zOrder + 0.001,
          });
        },
        color: r.handleColor,
        colorExpr: function (nodes, props) {
          if (colorMaps.hasOwnProperty(props.color))
            validateFunctionSignature(props.colorExpr, 3, 1);
          update(nodes, props);
        },
        lhs: validatedFn("lhs"),
        rhs: validatedFn("rhs"),
        rangeX: validatedRange("rangeX"),
        rangeY: validatedRange("rangeY"),
        rangeZ: validatedRange("rangeZ"),
        samples: validated("samples", validateReal),
        smooth: validated("smooth", validateReal),
        gridX: validated("gridX", validateReal),
        gridY: validated("gridY", validateReal),
        gridZ: validated("gridZ", validateReal),
        gridWidth: function (nodes, props) {
          validateReal(props.gridWidth);
          nodes.groupNode.select("line").set("width", props.gridWidth);
        },
        gridOpacity: function (nodes, props) {
          validateReal(props.gridOpacity);
          nodes.groupNode.select("line").set("opacity", props.gridOpacity);
        },
      };
      r.mathboxRender = function (parent) {
        /* All implicit-surface MathBox code lives in one group; this function MUST return it.
        Triangles: 2D matrix (width = triangles per row, items = 3 vertices); a 1D array
        would need a texture 3*#triangles wide, which breaks at MAX_TEXTURE_SIZE
        (that was the old 5400-triangle cap). */
        var group = parent.group();
        var trisNode = group.matrix({
          classes: ["tris"],
          channels: 3,
          items: 3,
          width: TRI_COLS,
          height: 1,
          live: !1,
        });
        var colsNode = group.matrix({
          classes: ["cols"],
          channels: 4,
          items: 3,
          width: TRI_COLS,
          height: 1,
          live: !1,
        });
        var normsNode = group.matrix({
          classes: ["norms"],
          channels: 3,
          items: 3,
          width: TRI_COLS,
          height: 1,
          live: !1,
        });
        group.strip({
          points: trisNode,
          colors: colsNode,
          normals: normsNode,
        });
        /* Level curves as independent 2-point lines */
        group
          .matrix({
            classes: ["lines"],
            channels: 3,
            items: SEG_LAYERS,
            width: 2,
            height: 1,
            live: !1,
          })
          .line({
            zBias: 5,
            width: 2,
            opacity: 0.5,
          });
        return group;
      };
      return r;
    }
  };
})();

/* ---- fork: vector field lines ---- */
export const VectorField = (function () {
  var FL_MAX_LINES = 500,
    FL_MAX_W = 2000,
    FL_GRID = 64,
    FL_BUDGET_MS = 12000;
  function flErr(prop, msg) {
    var e = new Error(msg);
    e.prop = prop;
    return e;
  }
  function flHalton(i, b) {
    var f = 1,
      r = 0;
    i = i + 1;
    while (i > 0) {
      f /= b;
      r += f * (i % b);
      i = Math.floor(i / b);
    }
    return r;
  }

  /* Raw field wrapper: returns [Fx,Fy,Fz,|F|] or null if undefined / non-real / infinite. Enforces the time budget. */
  function flMakeField(fn, deadline, sl, keepN) {
    var cnt = 0;
    return function (x, y, z) {
      if (sl) {
        if (sl.k === 0) x = sl.d;
        else if (sl.k === 1) y = sl.d;
        else z = sl.d;
      }
      if ((++cnt & 15) === 0 && Date.now() > deadline) {
        throw flErr(
          "expr",
          "Field-line computation took too long (more than " +
            FL_BUDGET_MS / 1000 +
            " s). Decrease the number of lines/seeds or use a cheaper field expression.",
        );
      }
      var v = fn(x, y, z);
      if (!v) return null;
      var a = v[0],
        b = v[1],
        c = v[2];
      if (
        typeof a !== "number" ||
        typeof b !== "number" ||
        typeof c !== "number"
      )
        return null;
      if (sl && !keepN) {
        if (sl.k === 0) a = 0;
        else if (sl.k === 1) b = 0;
        else c = 0;
      }
      var m = Math.sqrt(a * a + b * b + c * c);
      if (!(m < Infinity)) return null;
      return [a, b, c, m];
    };
  }

  /* Dormand-Prince 5(4) for the unit-speed direction field y' = s*F(y)/|F(y)| (step h = arclength). */
  var FL_A = [
    [],
    [1 / 5],
    [3 / 40, 9 / 40],
    [44 / 45, -56 / 15, 32 / 9],
    [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
    [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
    [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
  ];
  var FL_E = [
    71 / 57600,
    0,
    -71 / 16695,
    71 / 1920,
    -17253 / 339200,
    22 / 525,
    -1 / 40,
  ];
  function flDP(dir, s, cur, h) {
    var K = [[cur.tx, cur.ty, cur.tz]],
      i,
      j;
    for (i = 1; i <= 6; i++) {
      var ax = 0,
        ay = 0,
        az = 0,
        row = FL_A[i];
      for (j = 0; j < i; j++) {
        var c = row[j];
        if (c !== 0) {
          ax += c * K[j][0];
          ay += c * K[j][1];
          az += c * K[j][2];
        }
      }
      var d = dir(cur.x + h * ax, cur.y + h * ay, cur.z + h * az, s);
      if (!d) return null;
      K.push(d);
    }
    var ex = 0,
      ey = 0,
      ez = 0;
    for (i = 0; i < 7; i++) {
      var e = FL_E[i];
      ex += e * K[i][0];
      ey += e * K[i][1];
      ez += e * K[i][2];
    }
    var ax2 = 0,
      ay2 = 0,
      az2 = 0,
      row6 = FL_A[6];
    for (j = 0; j < 6; j++) {
      ax2 += row6[j] * K[j][0];
      ay2 += row6[j] * K[j][1];
      az2 += row6[j] * K[j][2];
    }
    var k7 = K[6];
    return {
      x: cur.x + h * ax2,
      y: cur.y + h * ay2,
      z: cur.z + h * az2,
      tx: k7[0],
      ty: k7[1],
      tz: k7[2],
      m: k7[3],
      err: h * Math.sqrt(ex * ex + ey * ey + ez * ez),
    };
  }
  function flHerm(a, b, hh, t, out) {
    var t2 = t * t,
      t3 = t2 * t,
      h00 = 2 * t3 - 3 * t2 + 1,
      h10 = t3 - 2 * t2 + t,
      h01 = -2 * t3 + 3 * t2,
      h11 = t3 - t2;
    out[0] = h00 * a.x + h10 * hh * a.tx + h01 * b.x + h11 * hh * b.tx;
    out[1] = h00 * a.y + h10 * hh * a.ty + h01 * b.y + h11 * hh * b.ty;
    out[2] = h00 * a.z + h10 * hh * a.tz + h01 * b.z + h11 * hh * b.tz;
  }
  function flSegDist(p, a, b) {
    var dx = b.x - a.x,
      dy = b.y - a.y,
      dz = b.z - a.z,
      l2 = dx * dx + dy * dy + dz * dz;
    var t =
      l2 > 0
        ? ((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / l2
        : 0;
    t = Math.max(0, Math.min(1, t));
    var qx = a.x + t * dx - p.x,
      qy = a.y + t * dy - p.y,
      qz = a.z + t * dz - p.z;
    return Math.sqrt(qx * qx + qy * qy + qz * qz);
  }

  /* One direction from the seed. Ends: "closed" (came back to the seed), "box" (left the box), "stop" (|F|~0 / step limit). */
  function flTraceHalf(ctx, seed, s) {
    var d0 = ctx.dir(seed.x, seed.y, seed.z, s);
    if (!d0)
      return {
        list: [],
        end: "stop",
      };
    var cur = {
      x: seed.x,
      y: seed.y,
      z: seed.z,
      tx: d0[0],
      ty: d0[1],
      tz: d0[2],
      m: d0[3],
    };
    var seedPt = cur,
      list = [cur],
      tol = ctx.tol,
      hmin = ctx.hmin,
      hmax = ctx.hmax;
    var h = Math.min(hmax, ctx.S / 200),
      length = 0,
      maxd = 0,
      tmp = [0, 0, 0];
    for (var step = 0; step < ctx.maxSteps && length < ctx.maxLen; step++) {
      var r = null,
        err = 0,
        hu = h,
        tries = 0;
      for (;;) {
        r = flDP(ctx.dir, s, cur, hu);
        if (r) {
          err = r.err;
          if (err <= tol || hu <= hmin * 1.0001) break;
          hu = Math.max(
            hmin,
            hu * Math.max(0.2, 0.9 * Math.pow(tol / err, 0.2)),
          );
        } else {
          if (hu <= hmin * 1.0001)
            return {
              list: list,
              end: "stop",
            };
          hu = Math.max(hmin, hu * 0.5);
        }
        if (++tries > 60)
          return {
            list: list,
            end: "stop",
          };
      }
      var nxt = {
        x: r.x,
        y: r.y,
        z: r.z,
        tx: r.tx,
        ty: r.ty,
        tz: r.tz,
        m: r.m,
      };
      if (!ctx.inside(nxt.x, nxt.y, nxt.z)) {
        var hh = Math.sqrt(
          Math.pow(nxt.x - cur.x, 2) +
            Math.pow(nxt.y - cur.y, 2) +
            Math.pow(nxt.z - cur.z, 2),
        );
        var lo = 0,
          hi = 1;
        for (var it = 0; it < 40; it++) {
          var mid = 0.5 * (lo + hi);
          flHerm(cur, nxt, hh, mid, tmp);
          if (ctx.inside(tmp[0], tmp[1], tmp[2])) lo = mid;
          else hi = mid;
        }
        flHerm(cur, nxt, hh, lo, tmp);
        var c2 = ctx.clamp(tmp);
        list.push({
          x: c2[0],
          y: c2[1],
          z: c2[2],
          tx: cur.tx + lo * (nxt.tx - cur.tx),
          ty: cur.ty + lo * (nxt.ty - cur.ty),
          tz: cur.tz + lo * (nxt.tz - cur.tz),
          m: cur.m + lo * (nxt.m - cur.m),
        });
        return {
          list: list,
          end: "box",
        };
      }
      length += hu;
      var ddx = nxt.x - seedPt.x,
        ddy = nxt.y - seedPt.y,
        ddz = nxt.z - seedPt.z;
      maxd = Math.max(maxd, Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz));
      if (
        ctx.allowClose &&
        length > 2.5 * hu &&
        maxd > 1.5 * hu &&
        flSegDist(seedPt, cur, nxt) < 0.6 * hu &&
        nxt.tx * seedPt.tx + nxt.ty * seedPt.ty + nxt.tz * seedPt.tz > 0
      ) {
        list.push({
          x: seedPt.x,
          y: seedPt.y,
          z: seedPt.z,
          tx: seedPt.tx,
          ty: seedPt.ty,
          tz: seedPt.tz,
          m: seedPt.m,
        });
        return {
          list: list,
          end: "closed",
        };
      }
      list.push(nxt);
      cur = nxt;
      h = Math.min(
        hmax,
        hu *
          Math.min(
            5,
            Math.max(0.2, 0.9 * Math.pow(tol / Math.max(err, 1e-300), 0.2)),
          ),
      );
    }
    return {
      list: list,
      end: "stop",
    };
  }
  function flTraceLine(ctx, seed) {
    var fw = flTraceHalf(ctx, seed, 1);
    if (fw.list.length < 1) return null;
    var verts,
      closed = false;
    if (fw.end === "closed") {
      verts = fw.list;
      closed = true;
    } else {
      var bw = flTraceHalf(ctx, seed, -1),
        back = [];
      for (var i = bw.list.length - 1; i >= 1; i--) {
        var q = bw.list[i];
        back.push({
          x: q.x,
          y: q.y,
          z: q.z,
          tx: -q.tx,
          ty: -q.ty,
          tz: -q.tz,
          m: q.m,
        });
      }
      verts = back.concat(fw.list);
    }
    if (verts.length < 2) return null;
    return {
      verts: verts,
      closed: closed,
    };
  }

  /* C1-smooth cubic Hermite resampling of the accepted points (no extra field evaluations). */
  function flResample(verts, S) {
    var X = [],
      M = [],
      tmp = [0, 0, 0],
      n = verts.length;
    for (var i = 0; i < n - 1; i++) {
      var a = verts[i],
        b = verts[i + 1];
      var hh = Math.sqrt(
        Math.pow(b.x - a.x, 2) +
          Math.pow(b.y - a.y, 2) +
          Math.pow(b.z - a.z, 2),
      );
      if (!(hh > 0)) continue;
      var ns = Math.min(8, Math.max(1, Math.ceil(hh / (S / 250))));
      for (var j = 0; j < ns; j++) {
        var t = j / ns;
        flHerm(a, b, hh, t, tmp);
        X.push(tmp[0], tmp[1], tmp[2]);
        M.push(a.m + t * (b.m - a.m));
      }
    }
    var L = verts[n - 1];
    X.push(L.x, L.y, L.z);
    M.push(L.m);
    var np = M.length;
    if (np > FL_MAX_W) {
      var stride = Math.ceil(np / FL_MAX_W),
        X2 = [],
        M2 = [];
      for (var k = 0; k < np; k += stride) {
        X2.push(X[3 * k], X[3 * k + 1], X[3 * k + 2]);
        M2.push(M[k]);
      }
      if ((np - 1) % stride !== 0) {
        X2.push(X[3 * np - 3], X[3 * np - 2], X[3 * np - 1]);
        M2.push(M[np - 1]);
      }
      return {
        X: X2,
        M: M2,
      };
    }
    return {
      X: X,
      M: M,
    };
  }
  function flHash(cs) {
    var map = new Map();
    function key(ix, iy, iz) {
      return ix * 1000003 + iy * 1009 + iz;
    }
    return {
      add: function (x, y, z) {
        var k = key(Math.floor(x / cs), Math.floor(y / cs), Math.floor(z / cs)),
          a = map.get(k);
        if (!a) {
          a = [];
          map.set(k, a);
        }
        a.push(x, y, z);
      },
      near: function (x, y, z, r) {
        var ix = Math.floor(x / cs),
          iy = Math.floor(y / cs),
          iz = Math.floor(z / cs),
          r2 = r * r;
        for (var a = -1; a <= 1; a++)
          for (var b = -1; b <= 1; b++)
            for (var c = -1; c <= 1; c++) {
              var arr = map.get(key(ix + a, iy + b, iz + c));
              if (!arr) continue;
              for (var i = 0; i < arr.length; i += 3) {
                var dx = arr[i] - x,
                  dy = arr[i + 1] - y,
                  dz = arr[i + 2] - z;
                if (dx * dx + dy * dy + dz * dz < r2) return true;
              }
            }
        return false;
      },
    };
  }

  /* Regular seeding on an axis-aligned plane. Density ~ max(0, sgn*F.n): every line carries (about) the same flux.
  pattern "grid": flux-quantile grid (columns of equal flux, rows of equal flux inside each column; odd counts -> symmetric).
  pattern "rings": centre point + rings of equal flux around the centre of the plane (axisymmetric fields). */
  function flNoFlux() {
    return flErr(
      "seedPlane",
      "No field flux through the seed plane in the given box (F\u00b7n \u2264 0 everywhere). Check the sign of the axis or the position of the plane.",
    );
  }
  function flPlaneSeeds(raw, ranges, plane, N, pattern, dims) {
    var a = plane[0],
      d = plane[1],
      k = Math.abs(a) - 1,
      sgn = a > 0 ? 1 : -1;
    var uI = [1, 0, 0][k],
      vI = [2, 2, 1][k];
    var u0 = ranges[uI][0],
      u1 = ranges[uI][1],
      v0 = ranges[vI][0],
      v1 = ranges[vI][1],
      p = [0, 0, 0],
      res = [],
      i,
      j;
    function wt(u, v) {
      p[k] = d;
      p[uI] = u;
      p[vI] = v;
      var f = raw(p[0], p[1], p[2]);
      return f ? Math.max(0, sgn * f[k]) : 0;
    }
    function pt(u, v) {
      var q = [0, 0, 0];
      q[k] = d;
      q[uI] = u;
      q[vI] = v;
      return q;
    }
    if (pattern === "rings") {
      var cu = (u0 + u1) / 2,
        cv = (v0 + v1) / 2,
        Rm = 0.5 * Math.min(u1 - u0, v1 - v0),
        NS = 300,
        dr = Rm / NS,
        cum = [0];
      for (i = 0; i < NS; i++) {
        var r = (i + 0.5) * dr;
        cum.push(cum[i] + wt(cu + r, cv) * 2 * Math.PI * r * dr);
      }
      var tot = cum[NS];
      if (!(tot > 0)) throw flNoFlux();
      var rAt = function (F) {
        var ii = 0;
        while (ii < NS - 1 && cum[ii + 1] < F) ii++;
        return (
          (ii + (F - cum[ii]) / Math.max(1e-300, cum[ii + 1] - cum[ii])) * dr
        );
      };
      var nr = Math.max(1, Math.round(Math.sqrt(Math.max(1, N - 1) / Math.PI))),
        per = Math.max(1, Math.round((N - 1) / nr));
      if (wt(cu, cv) > 0) res.push(pt(cu, cv));
      for (var q = 0; q < nr; q++) {
        var rr = rAt(((q + 0.5) / nr) * tot),
          off = ((q % 2) * Math.PI) / per;
        for (j = 0; j < per; j++) {
          var ph = off + (j / per) * 2 * Math.PI;
          res.push(pt(cu + rr * Math.cos(ph), cv + rr * Math.sin(ph)));
        }
      }
      return res;
    }
    var G = 48,
      du = (u1 - u0) / G,
      dv = (v1 - v0) / G,
      colCum = [],
      cumC = [0],
      WT = [],
      allw = [];
    for (i = 0; i < G; i++) {
      WT.push([]);
      for (j = 0; j < G; j++) {
        var w0_ = wt(u0 + (i + 0.5) * du, v0 + (j + 0.5) * dv);
        WT[i].push(w0_);
        if (w0_ > 0) allw.push(w0_);
      }
    }
    allw.sort(function (a, b) {
      return a - b;
    });
    var capw = allw.length ? 1.5 * allw[Math.floor(allw.length / 2)] : 0;
    for (i = 0; i < G; i++) {
      var cz = [0];
      for (j = 0; j < G; j++) cz.push(cz[j] + Math.min(WT[i][j], capw) * dv);
      colCum.push(cz);
      cumC.push(cumC[i] + cz[G] * du);
    }
    var T = cumC[G];
    if (!(T > 0)) throw flNoFlux();
    var nC = (dims ? dims[0] : Math.max(1, Math.round(Math.sqrt(N)))) | 1,
      nR = (dims ? dims[1] : Math.max(1, Math.round(N / nC))) | 1;
    for (var c = 0; c < nC; c++) {
      var tx = ((c + 0.5) / nC) * T,
        ix = 0;
      while (ix < G - 1 && cumC[ix + 1] < tx) ix++;
      var fx = (tx - cumC[ix]) / Math.max(1e-300, cumC[ix + 1] - cumC[ix]),
        u = u0 + (ix + fx) * du,
        cz2 = colCum[ix],
        tz = cz2[G];
      if (!(tz > 0)) continue;
      for (var r2 = 0; r2 < nR; r2++) {
        var ty = ((r2 + 0.5) / nR) * tz,
          iz = 0;
        while (iz < G - 1 && cz2[iz + 1] < ty) iz++;
        var fz = (ty - cz2[iz]) / Math.max(1e-300, cz2[iz + 1] - cz2[iz]);
        res.push(pt(u, v0 + (iz + fz) * dv));
      }
    }
    return res;
  }

  /* Slice mode: seeds on the line (slice plane) x (seed plane); density ~ max(0, sgn*F.n) along the line -> equal flux between neighbouring lines. */
  /* fork: seedPlane [axis, offset, radius] starts lines only within that distance of the axis */
  function flSeedRegion(raw, plane) {
    var r = plane[2],
      k = Math.abs(plane[0]) - 1;
    if (!r) return raw;
    return function (x, y, z) {
      var p = [x, y, z];
      p[k] = 0;
      return p[0] * p[0] + p[1] * p[1] + p[2] * p[2] < r * r ? raw(x, y, z) : null;
    };
  }
  function flLineSeeds(raw, ranges, sl, plane, N) {
    var a = plane[0],
      d = plane[1],
      ka = Math.abs(a) - 1,
      sgn = a > 0 ? 1 : -1,
      k = sl.k,
      w = 3 - k - ka;
    var w0 = ranges[w][0],
      w1 = ranges[w][1],
      G = 400,
      dw = (w1 - w0) / G,
      cum = [0],
      p = [0, 0, 0],
      i;
    var wv = [],
      sm = 0,
      np_ = 0;
    for (i = 0; i < G; i++) {
      p[k] = sl.d;
      p[ka] = d;
      p[w] = w0 + (i + 0.5) * dw;
      var f = raw(p[0], p[1], p[2]),
        ww = f ? Math.max(0, sgn * f[ka]) : 0;
      wv.push(ww);
      if (ww > 0) {
        sm += ww;
        np_++;
      }
    }
    var pos = wv
        .filter(function (x) {
          return x > 0;
        })
        .sort(function (a, b) {
          return a - b;
        }),
      med = pos.length ? pos[Math.floor(pos.length / 2)] : 0;
    var cap =
      8 *
      med; /* no seeds where the field is singular (thin wires): such lines would crawl around the wire */
    for (i = 0; i < G; i++) cum.push(cum[i] + (wv[i] > cap ? 0 : wv[i]) * dw);
    var tot = cum[G];
    if (!(tot > 0))
      throw flErr(
        "seedPlane",
        "No in-plane flux through the seed line (slice plane \u2229 seed plane). Check the sign of the axis or the offset of the seed plane.",
      );
    var res = [];
    for (var j = 0; j < N; j++) {
      var tg = ((j + 0.5) / N) * tot,
        ii = 0;
      while (ii < G - 1 && cum[ii + 1] < tg) ii++;
      var f2 = (tg - cum[ii]) / Math.max(1e-300, cum[ii + 1] - cum[ii]),
        q = [0, 0, 0];
      q[k] = sl.d;
      q[ka] = d;
      q[w] = w0 + (ii + f2) * dw;
      res.push(q);
    }
    return res;
  }

  /* Heat map of |F| on the slice plane (full field magnitude, G x G grid). */
  function flBuildHeat(spec) {
    var deadline = Date.now() + FL_BUDGET_MS,
      raw = flMakeField(spec.fn, deadline, spec.slice, true);
    var sl = spec.slice,
      k = sl.k,
      uI = [1, 0, 0][k],
      vI = [2, 2, 1][k],
      R = [spec.rx, spec.ry, spec.rz],
      G = 40;
    var pts = new Float32Array(G * G * 3),
      mag = new Float32Array(G * G),
      Fm = 0,
      i,
      j,
      p = [0, 0, 0];
    for (j = 0; j < G; j++)
      for (i = 0; i < G; i++) {
        p[k] = sl.d;
        p[uI] = R[uI][0] + ((R[uI][1] - R[uI][0]) * i) / (G - 1);
        p[vI] = R[vI][0] + ((R[vI][1] - R[vI][0]) * j) / (G - 1);
        var o = j * G + i,
          f = raw(p[0], p[1], p[2]);
        pts[3 * o] = p[0];
        pts[3 * o + 1] = p[1];
        pts[3 * o + 2] = p[2];
        mag[o] = f ? f[3] : 0;
        if (mag[o] > Fm) Fm = mag[o];
      }
    return {
      G: G,
      pts: pts,
      mag: mag,
      Fmax: Fm,
    };
  }

  /* Auto seeding from the stop spheres (= point charges). Every sphere gets round(N*|flux|/max|flux|) seeds on a sphere of radius 1.15*r
  (slice mode: on the circle cut by the slice plane, equal in-plane flux, even count). Sources (net outflow) go first and are always traced.
  Sinks (net inflow) come after; a sink seed is dropped when an already traced line passes closer than `sep` (so lines coming from the sources are
  never duplicated, and only the gaps - lines that arrive from beyond the box / from infinity - are filled). */
  function flAutoSeeds(spec, deadline) {
    var rawF = flMakeField(spec.fn, deadline, null),
      raw = flMakeField(spec.fn, deadline, spec.slice),
      sl = spec.slice,
      stops = spec.stops,
      N = spec.autoN;
    var info = [],
      i,
      j,
      a,
      b,
      maxF = 0;
    for (i = 0; i < stops.length; i++) {
      var st = stops[i],
        R = 1.15 * st[3],
        NT = 24,
        NP = 48,
        flux = 0,
        dA = (4 * Math.PI * R * R) / (NT * NP);
      if (!(R > 0)) continue;
      for (a = 0; a < NT; a++) {
        var ct = 1 - (2 * (a + 0.5)) / NT,
          sn = Math.sqrt(Math.max(0, 1 - ct * ct));
        for (b = 0; b < NP; b++) {
          var ph = (2 * Math.PI * (b + 0.5)) / NP,
            nx = sn * Math.cos(ph),
            ny = sn * Math.sin(ph),
            f = rawF(st[0] + R * nx, st[1] + R * ny, st[2] + R * ct);
          if (f) flux += (f[0] * nx + f[1] * ny + f[2] * ct) * dA;
        }
      }
      info.push({
        st: st,
        R: R,
        flux: flux,
      });
      if (Math.abs(flux) > maxF) maxF = Math.abs(flux);
    }
    var out = {
        seeds: [],
        sep: [],
        tier: [],
      },
      tierId = 0,
      tierFlux = null;
    if (!(maxF > 0)) return out;
    var src = info
        .filter(function (o) {
          return o.flux > 0;
        })
        .sort(function (x, y) {
          return y.flux - x.flux;
        }),
      snk = info
        .filter(function (o) {
          return o.flux < 0;
        })
        .sort(function (x, y) {
          return x.flux - y.flux;
        });
    function addSphere(o, isSink) {
      var i,
        j,
        af = Math.abs(o.flux),
        rel = af / maxF;
      if (rel < 0.03) return;
      var n = Math.max(1, Math.round(N * rel)),
        sg = o.flux > 0 ? 1 : -1,
        st = o.st,
        R = o.R,
        c;
      /* Spheres with equal |flux| (mirror-image charges) form one tier: their seeds are filtered only against lines of EARLIER tiers,
      so the result does not depend on the order in which equal charges are processed. */
      if (
        tierFlux === null ||
        (o.flux > 0 ? 1 : -1) !== (tierFlux > 0 ? 1 : -1) ||
        Math.abs(af - Math.abs(tierFlux)) > 1e-3 * maxF
      ) {
        tierId++;
        tierFlux = o.flux;
      }
      var tid = tierId;
      if (sl) {
        var k = sl.k,
          uI = [1, 0, 0][k],
          vI = [2, 2, 1][k],
          dl = st[k] - sl.d;
        if (Math.abs(dl) >= R) return;
        var rr = Math.sqrt(R * R - dl * dl),
          M = 720,
          cum = [0],
          p = [0, 0, 0],
          tw;
        n = 2 * Math.max(2, Math.round(n / 2));
        /* Origin of the angular partition: direction of the flux centroid (equivariant under mirror/rotation of the scene),
        so mirror-image charges get mirror-image seeds. Falls back to angle 0 when the flux is (nearly) uniform. */
        var wA = [],
          cx_ = 0,
          cy_ = 0,
          sw_ = 0,
          th0 = 0;
        for (i = 0; i < M; i++) {
          var thA = (2 * Math.PI * (i + 0.5)) / M;
          p[k] = sl.d;
          p[uI] = st[uI] + rr * Math.cos(thA);
          p[vI] = st[vI] + rr * Math.sin(thA);
          var fA = raw(p[0], p[1], p[2]),
            wa = fA
              ? Math.max(
                  0,
                  sg * (fA[uI] * Math.cos(thA) + fA[vI] * Math.sin(thA)),
                )
              : 0;
          wA.push(wa);
          cx_ += wa * Math.cos(thA);
          cy_ += wa * Math.sin(thA);
          sw_ += wa;
        }
        if (sw_ > 0 && Math.hypot(cx_, cy_) > 1e-3 * sw_)
          th0 = Math.atan2(cy_, cx_);
        for (i = 0; i < M; i++) {
          var th = th0 + (2 * Math.PI * (i + 0.5)) / M;
          p[k] = sl.d;
          p[uI] = st[uI] + rr * Math.cos(th);
          p[vI] = st[vI] + rr * Math.sin(th);
          var f = raw(p[0], p[1], p[2]),
            w = f
              ? Math.max(0, sg * (f[uI] * Math.cos(th) + f[vI] * Math.sin(th)))
              : 0;
          cum.push(cum[i] + w);
        }
        tw = cum[M];
        var sep = isSink ? (0.5 * 2 * Math.PI * rr) / n : 0;
        for (j = 0; j < n; j++) {
          var th2;
          if (tw > 0) {
            var tg = ((j + 0.5) / n) * tw,
              ii = 0;
            while (ii < M - 1 && cum[ii + 1] < tg) ii++;
            th2 =
              th0 +
              (2 *
                Math.PI *
                (ii +
                  (tg - cum[ii]) / Math.max(1e-300, cum[ii + 1] - cum[ii]))) /
                M;
          } else th2 = th0 + (2 * Math.PI * (j + 0.5)) / n;
          var q = [0, 0, 0];
          q[k] = sl.d;
          q[uI] = st[uI] + rr * Math.cos(th2);
          q[vI] = st[vI] + rr * Math.sin(th2);
          out.seeds.push(q);
          out.sep.push(sep);
          out.tier.push(tid);
        }
      } else {
        n = Math.max(6, n);
        var sep3 = isSink ? 0.8 * Math.sqrt((4 * Math.PI * R * R) / n) : 0,
          GA = Math.PI * (3 - Math.sqrt(5));
        for (j = 0; j < n; j++) {
          var z = 1 - (2 * (j + 0.5)) / n,
            rz = Math.sqrt(Math.max(0, 1 - z * z)),
            ph2 = j * GA,
            nx2 = rz * Math.cos(ph2),
            ny2 = rz * Math.sin(ph2),
            q3 = [st[0] + R * nx2, st[1] + R * ny2, st[2] + R * z],
            f3 = rawF(q3[0], q3[1], q3[2]);
          if (!f3 || sg * (f3[0] * nx2 + f3[1] * ny2 + f3[2] * z) <= 0)
            continue;
          out.seeds.push(q3);
          out.sep.push(sep3);
          out.tier.push(tid);
        }
      }
    }
    for (i = 0; i < src.length; i++) addSphere(src[i], false);
    for (i = 0; i < snk.length; i++) addSphere(snk[i], true);
    return out;
  }
  function flGridSeeds(ranges, counts) {
    var out = [],
      n = counts;
    function pos(a, i) {
      return n[a] === 1
        ? 0.5 * (ranges[a][0] + ranges[a][1])
        : ranges[a][0] + (i * (ranges[a][1] - ranges[a][0])) / (n[a] - 1);
    }
    for (var i = 0; i < n[0]; i++)
      for (var j = 0; j < n[1]; j++)
        for (var l = 0; l < n[2]; l++)
          out.push([pos(0, i), pos(1, j), pos(2, l)]);
    return out;
  }

  /* spec: {fn, rx, ry, rz, seeds|null, plane|null, N, counts}. Returns {lines:[{X,M,closed}], Fmax, S}. */
  /* Auto-seed post-filter: removes field lines that run (almost) on top of other lines for a long stretch.
  Cause: near a saddle (neutral point between like charges, or a "bottleneck" of a near-null) the exit position of a line
  scales like (seed angle)^2, so the innermost lines from different charges are squeezed onto one curve.
  Lines of a hugging cluster are removed symmetrically: even-sized cluster -> all removed, odd-sized -> the most central one stays. */
  function flThinHuggers(lines, stops, S, N, isSlice) {
    var n = lines.length,
      ds = S / 150,
      i,
      j,
      k,
      m,
      beta = THIN_BETA,
      smp = [],
      cs = 1e-9,
      map = new Map();
    if (n < 3 || !stops || !stops.length) return lines;
    var Rmin = Infinity;
    for (i = 0; i < stops.length; i++) Rmin = Math.min(Rmin, stops[i][3]);
    var Nn = Math.max(8, N);
    function rho(x, y, z) {
      var r = Infinity;
      for (var u = 0; u < stops.length; u++) {
        var st = stops[u],
          dx = x - st[0],
          dy = y - st[1],
          dz = z - st[2],
          d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < r) r = d;
      }
      return {
        r: r,
        rho: Math.max(
          (beta * 2 * Math.PI * r) / Nn,
          isSlice ? THIN_FLOOR_SL * S : 0,
        ),
      };
    }
    var tot = [];
    for (i = 0; i < n; i++) {
      var X = lines[i].X,
        cnt = X.length / 3,
        P = [],
        acc = 0,
        lastS = 0,
        L = 0;
      for (k = 0; k < cnt; k++) {
        if (k > 0)
          L += Math.sqrt(
            Math.pow(X[3 * k] - X[3 * k - 3], 2) +
              Math.pow(X[3 * k + 1] - X[3 * k - 2], 2) +
              Math.pow(X[3 * k + 2] - X[3 * k - 1], 2),
          );
        if (k === 0 || L - lastS >= ds || k === cnt - 1) {
          var q = rho(X[3 * k], X[3 * k + 1], X[3 * k + 2]);
          P.push({
            x: X[3 * k],
            y: X[3 * k + 1],
            z: X[3 * k + 2],
            r: q.r,
            rho: q.rho,
            l: i,
          });
          lastS = L;
        }
      }
      smp.push(P);
      tot.push(L);
      for (k = 0; k < P.length; k++) cs = Math.max(cs, P[k].rho);
    }
    cs = Math.max(cs, 1e-6);
    function key(a, b, c) {
      return (a * 73856093) ^ (b * 19349663) ^ (c * 83492791);
    }
    for (i = 0; i < n; i++)
      for (k = 0; k < smp[i].length; k++) {
        var p = smp[i][k],
          kk = key(
            Math.floor(p.x / cs),
            Math.floor(p.y / cs),
            Math.floor(p.z / cs),
          ),
          a = map.get(kk);
        if (!a) {
          a = [];
          map.set(kk, a);
        }
        a.push(p);
      }
    var hug = new Array(n).fill(0),
      adj = [],
      crowd = [];
    for (i = 0; i < n; i++) {
      adj.push(new Set());
      crowd.push([]);
    }
    for (i = 0; i < n; i++) {
      var P2 = smp[i];
      for (k = 0; k < P2.length; k++) {
        var p2 = P2[k];
        if (p2.r < 3 * Rmin)
          continue; /* near its own charge lines are meant to be close */
        var ix = Math.floor(p2.x / cs),
          iy = Math.floor(p2.y / cs),
          iz = Math.floor(p2.z / cs),
          hit = false;
        for (var a1 = -1; a1 <= 1; a1++)
          for (var b1 = -1; b1 <= 1; b1++)
            for (var c1 = -1; c1 <= 1; c1++) {
              var arr = map.get(key(ix + a1, iy + b1, iz + c1));
              if (!arr) continue;
              for (m = 0; m < arr.length; m++) {
                var qn = arr[m];
                if (qn.l === i) continue;
                var dx = qn.x - p2.x,
                  dy = qn.y - p2.y,
                  dz = qn.z - p2.z;
                if (dx * dx + dy * dy + dz * dz < p2.rho * p2.rho) {
                  hit = true;
                  adj[i].add(qn.l);
                }
              }
            }
        if (hit) {
          hug[i] += ds;
          crowd[i].push(p2);
        }
      }
    }
    /* A line traced from a sink seed that ends at a source is, by construction, a duplicate of that source's line. If it runs along a
    non-sink line for a noticeable stretch it is dropped on its own (the source line stays), instead of waiting for the generic
    threshold: this is what produced two nearly coincident lines when the sink seed fell just outside the seed-rejection radius. */
    var dupDrop = new Array(n).fill(false);
    for (i = 0; i < n; i++) {
      if (!lines[i].sink || !(hug[i] > THIN_DUP * S)) continue;
      adj[i].forEach(function (w) {
        if (!lines[w].sink) dupDrop[i] = true;
      });
    }
    var marked = [];
    for (i = 0; i < n; i++)
      marked.push(
        !dupDrop[i] &&
          hug[i] >
            Math.max(
              (isSlice ? THIN_MINLEN_SL : THIN_MINLEN) * S,
              (isSlice ? THIN_FRAC_SL : THIN_FRAC) * tot[i],
            ),
      );
    /* clusters of marked lines */
    var comp = new Array(n).fill(-1),
      nc = 0,
      groups = [];
    for (i = 0; i < n; i++) {
      if (!marked[i] || comp[i] >= 0) continue;
      var stack = [i],
        g = [];
      comp[i] = nc;
      while (stack.length) {
        var v = stack.pop();
        g.push(v);
        adj[v].forEach(function (w) {
          if (marked[w] && comp[w] < 0) {
            comp[w] = nc;
            stack.push(w);
          }
        });
      }
      groups.push(g);
      nc++;
    }
    var drop = new Array(n).fill(false);
    groups.forEach(function (g) {
      var keep = -1;
      if (g.length % 2 === 0 && isSlice) {
        /* slice: lines on both sides of a separatrix of the in-plane flow run on top of each other (in 3D they are separated along the normal
        axis). Keep the one with the shortest length when it is unique; if two lines tie (mirror images of each other) neither is kept. */
        var gs = g.slice().sort(function (a, b) {
          return tot[a] - tot[b];
        });
        if (tot[gs[1]] - tot[gs[0]] > 1e-3 * Math.max(tot[gs[1]], 1e-9))
          keep = gs[0];
      }
      if (g.length % 2 === 1) {
        var best = Infinity;
        g.forEach(function (a) {
          var s = 0;
          g.forEach(function (b) {
            if (a === b) return;
            var cr = crowd[a].length ? crowd[a] : smp[a],
              sum = 0;
            for (var t = 0; t < cr.length; t++) {
              var md = Infinity;
              for (var u = 0; u < smp[b].length; u++) {
                var sb = smp[b][u],
                  ddx = sb.x - cr[t].x,
                  ddy = sb.y - cr[t].y,
                  ddz = sb.z - cr[t].z,
                  dd = ddx * ddx + ddy * ddy + ddz * ddz;
                if (dd < md) md = dd;
              }
              sum += Math.sqrt(md);
            }
            s += sum / cr.length;
          });
          if (s < best - 1e-12) {
            best = s;
            keep = a;
          }
        });
      }
      g.forEach(function (a) {
        if (a !== keep) drop[a] = true;
      });
    });
    var out = [];
    for (i = 0; i < n; i++) if (!drop[i] && !dupDrop[i]) out.push(lines[i]);
    return out;
  }
  var THIN_BETA = 0.14,
    THIN_MINLEN = 0.1,
    THIN_FRAC = 0.25,
    THIN_DUP = 0.03,
    THIN_MINLEN_SL = 0.03,
    THIN_FRAC_SL = 0.06,
    THIN_FLOOR_SL = 0.004;
  function flBuild(spec) {
    var deadline = Date.now() + FL_BUDGET_MS;
    var raw = flMakeField(spec.fn, deadline, spec.slice);
    var ranges = [spec.rx, spec.ry, spec.rz];
    var S = Math.max(
      spec.rx[1] - spec.rx[0],
      spec.ry[1] - spec.ry[0],
      spec.rz[1] - spec.rz[0],
    );
    var seeds,
      mode,
      cull = false,
      dsep = 0,
      autoSep = null,
      autoTier = null,
      pend = [],
      curTier = -1;
    if (spec.auto) {
      var asd = flAutoSeeds(spec, deadline);
      seeds = asd.seeds;
      autoSep = asd.sep;
      autoTier = asd.tier;
      mode = "auto";
    } else if (spec.seeds) {
      seeds = spec.seeds;
      mode = "list";
      if (spec.slice)
        seeds = seeds.map(function (q) {
          var r = q.slice();
          r[spec.slice.k] = spec.slice.d;
          return r;
        });
    } else if (spec.plane && spec.slice) {
      seeds = null;
      mode = "line";
      if (spec.pattern !== "rings") {
        var rawF = flMakeField(spec.fn, deadline, null),
          allS = flPlaneSeeds(flSeedRegion(rawF, spec.plane),
            ranges,
            spec.plane,
            spec.N,
            spec.pattern,
            spec.dims,
          ),
          kk = spec.slice.k,
          tolS = 0.02 * S;
        var subS = allS.filter(function (q) {
          return Math.abs(q[kk] - spec.slice.d) < tolS;
        });
        if (subS.length >= 2) {
          seeds = subS.map(function (q) {
            var r = q.slice();
            r[kk] = spec.slice.d;
            return r;
          });
          mode = "plane-subset";
        }
      }
      if (!seeds)
        seeds = flLineSeeds(flSeedRegion(raw, spec.plane), ranges, spec.slice, spec.plane, spec.N);
    } else if (spec.plane) {
      seeds = flPlaneSeeds(flSeedRegion(raw, spec.plane),
        ranges,
        spec.plane,
        spec.N,
        spec.pattern,
        spec.dims,
      );
      mode = "plane";
    } else {
      seeds = flGridSeeds(ranges, spec.counts);
      mode = "grid";
      cull = true;
      if (spec.slice)
        for (var si = 0; si < seeds.length; si++)
          seeds[si][spec.slice.k] = spec.slice.d;
      var sp = Infinity;
      for (var a = 0; a < 3; a++)
        if (spec.counts[a] > 1)
          sp = Math.min(
            sp,
            (ranges[a][1] - ranges[a][0]) / (spec.counts[a] - 1),
          );
      dsep = isFinite(sp) ? 0.35 * sp : 0.02 * S;
    }
    var Fref = 0,
      i,
      fm = [];
    for (i = 0; i < seeds.length; i++) {
      var f0 = raw(seeds[i][0], seeds[i][1], seeds[i][2]);
      if (
        f0 &&
        f0[3] > 0 &&
        isFinite(f0[3]) &&
        seeds[i][0] >= ranges[0][0] &&
        seeds[i][0] <= ranges[0][1] &&
        seeds[i][1] >= ranges[1][0] &&
        seeds[i][1] <= ranges[1][1] &&
        seeds[i][2] >= ranges[2][0] &&
        seeds[i][2] <= ranges[2][1]
      )
        fm.push(f0[3]);
    }
    fm.sort(function (a, b) {
      return a - b;
    });
    if (fm.length) Fref = fm[Math.floor(fm.length / 2)];
    if (!(Fref > 0))
      throw flErr("expr", t('The field is zero or undefined at all seed points.'));
    var ctx = {
      S: S,
      tol: 4e-6 * S,
      hmin: 2e-4 * S,
      hmax: S / 25,
      maxSteps: 1500,
      maxLen: 60 * S,
      allowClose: true,
      mMin: 1e-6 * Fref,
      mMax: 30 * Fref,
      dir: function (x, y, z, s) {
        if (spec.stops)
          for (var u = 0; u < spec.stops.length; u++) {
            var st = spec.stops[u],
              dx = x - st[0],
              dy = y - st[1],
              dz = z - st[2];
            if (dx * dx + dy * dy + dz * dz < st[3] * st[3]) return null;
          }
        var v = raw(x, y, z);
        if (!v || v[3] <= ctx.mMin || v[3] > ctx.mMax) return null;
        var q = s / v[3];
        return [v[0] * q, v[1] * q, v[2] * q, v[3]];
      },
      inside: function (x, y, z) {
        return (
          x >= ranges[0][0] &&
          x <= ranges[0][1] &&
          y >= ranges[1][0] &&
          y <= ranges[1][1] &&
          z >= ranges[2][0] &&
          z <= ranges[2][1]
        );
      },
      clamp: function (p) {
        return [
          Math.min(ranges[0][1], Math.max(ranges[0][0], p[0])),
          Math.min(ranges[1][1], Math.max(ranges[1][0], p[1])),
          Math.min(ranges[2][1], Math.max(ranges[2][0], p[2])),
        ];
      },
    };
    var autoCS = 0,
      autoGap = 1e9;
    if (autoSep)
      for (var ai = 0; ai < autoSep.length; ai++) {
        autoCS = Math.max(autoCS, autoSep[ai]);
        if (autoSep[ai] > 0) autoGap = Math.min(autoGap, autoSep[ai] / 4);
      }
    var hash = cull
        ? flHash(dsep)
        : autoSep
          ? flHash(Math.max(autoCS, 1e-6))
          : null,
      lines = [],
      Fmax = 0;
    for (i = 0; i < seeds.length; i++) {
      var sd = seeds[i];
      if (!ctx.inside(sd[0], sd[1], sd[2])) continue;
      if (lines.length >= FL_MAX_LINES) break;
      if (autoTier && autoTier[i] !== curTier) {
        for (var pi = 0; pi < pend.length; pi += 3)
          hash.add(pend[pi], pend[pi + 1], pend[pi + 2]);
        pend = [];
        curTier = autoTier[i];
      }
      if (cull && hash.near(sd[0], sd[1], sd[2], dsep)) continue;
      if (
        autoSep &&
        autoSep[i] > 0 &&
        hash.near(sd[0], sd[1], sd[2], autoSep[i])
      )
        continue;
      var tl = flTraceLine(ctx, {
        x: sd[0],
        y: sd[1],
        z: sd[2],
      });
      if (!tl) continue;
      var rs = flResample(tl.verts, S);
      if (rs.M.length < 2) continue;
      for (var q = 0; q < rs.M.length; q++) {
        if (rs.M[q] > Fmax) Fmax = rs.M[q];
        if (hash) {
          if (autoTier) {
            /* dense points (gap <= autoGap): the "is there a line near this seed" test must not depend on where the samples happen to fall */
            if (q > 0) {
              var gx = rs.X[3 * q] - rs.X[3 * q - 3],
                gy = rs.X[3 * q + 1] - rs.X[3 * q - 2],
                gz = rs.X[3 * q + 2] - rs.X[3 * q - 1],
                gl = Math.sqrt(gx * gx + gy * gy + gz * gz),
                gn = Math.min(200, Math.ceil(gl / autoGap));
              for (var gi = 1; gi < gn; gi++) {
                var gt = gi / gn;
                pend.push(
                  rs.X[3 * q - 3] + gt * gx,
                  rs.X[3 * q - 2] + gt * gy,
                  rs.X[3 * q - 1] + gt * gz,
                );
              }
            }
            pend.push(rs.X[3 * q], rs.X[3 * q + 1], rs.X[3 * q + 2]);
          } else hash.add(rs.X[3 * q], rs.X[3 * q + 1], rs.X[3 * q + 2]);
        }
      }
      lines.push({
        X: rs.X,
        M: rs.M,
        closed: tl.closed,
        sink: !!(autoSep && autoSep[i] > 0),
      });
    }
    if (mode === "auto")
      lines = flThinHuggers(lines, spec.stops, S, spec.autoN, !!spec.slice);
    return {
      lines: lines,
      Fmax: Fmax,
      S: S,
      mode: mode,
    };
  }

  /* Classic arrows on the sample grid. */
  function flBuildArrows(spec) {
    var deadline = Date.now() + FL_BUDGET_MS;
    var raw = flMakeField(spec.fn, deadline, spec.slice);
    var ranges = [spec.rx, spec.ry, spec.rz];
    var pts = flGridSeeds(ranges, spec.counts),
      out = [],
      Fmax = 0;
    if (spec.slice)
      for (var sj = 0; sj < pts.length; sj++)
        pts[sj][spec.slice.k] = spec.slice.d;
    for (var i = 0; i < pts.length; i++) {
      var f = raw(pts[i][0], pts[i][1], pts[i][2]);
      if (!f) continue;
      out.push({
        p: pts[i],
        v: [f[0], f[1], f[2]],
        m: f[3],
      });
      if (f[3] > Fmax) Fmax = f[3];
    }
    return {
      arrows: out,
      Fmax: Fmax,
    };
  }
  var flUid = 0;
  function flLog(m) {
    try {
      if (window.mathDiag) window.mathDiag.add("vf", m);
    } catch (e) {}
  }

  /* Reads and validates the props; returns null while the basic inputs are not valid yet (their own handlers report that). */
  function flRead(p) {
    if (
      !isVector(p.rangeX, 2) ||
      !isVector(p.rangeY, 2) ||
      !isVector(p.rangeZ, 2) ||
      !hasFunctionSignature(p.expr, 3, 3)
    )
      return null;
    var rn = ["rangeX", "rangeY", "rangeZ"],
      rs = [p.rangeX, p.rangeY, p.rangeZ],
      i;
    for (i = 0; i < 3; i++)
      if (!(rs[i][1] > rs[i][0]))
        throw flErr(
          rn[i],
          "The range must be increasing: [min, max] with min < max.",
        );
    var slice = null,
      sl0 = p.slice;
    if (Array.isArray(sl0)) {
      if (
        !isVector(sl0, 2) ||
        [0, 1, 2, 3].indexOf(Math.abs(sl0[0])) < 0 ||
        sl0[0] !== Math.round(sl0[0])
      )
        throw flErr(
          "slice",
          "Expected [axis, offset] or [axis, offset, radius]: axis = 1 (x), 2 (y) or 3 (z) is the normal of the slice plane, the offset is the plane position; axis 0 (or empty) switches the slice off.",
        );
      if (sl0[0] !== 0) {
        var ks = Math.abs(sl0[0]) - 1;
        if (sl0[1] < rs[ks][0] || sl0[1] > rs[ks][1])
          throw flErr(
            "slice",
            "The slice plane lies outside the box (check the range of this axis).",
          );
        slice = {
          k: ks,
          d: sl0[1],
        };
      }
    } else if (isReal(sl0) || typeof sl0 === "boolean")
      throw flErr(
        "slice",
        "Expected [axis, offset] (or leave empty to switch the slice off).",
      );
    var stops = null,
      ss0 = p.stopSpheres;
    if (Array.isArray(ss0) && ss0.length > 0) {
      if (isVector(ss0, 4)) stops = [ss0];
      else {
        for (i = 0; i < ss0.length; i++)
          if (!isVector(ss0[i], 4))
            throw flErr(
              "stopSpheres",
              "Expected a sphere [x, y, z, r] or a list of such spheres.",
            );
        stops = ss0.slice();
      }
    } else if (isReal(ss0) || typeof ss0 === "boolean")
      throw flErr(
        "stopSpheres",
        "Expected a sphere [x, y, z, r] or a list of such spheres (or leave empty).",
      );
    var asLines = p.fieldLines !== false;
    var spec = {
      stops: stops,
      slice: slice,
      fn: p.expr,
      rx: rs[0],
      ry: rs[1],
      rz: rs[2],
      arrows: !asLines,
      seeds: null,
      plane: null,
      N: 0,
      counts: null,
    };
    var needGrid = !asLines;
    if (asLines) {
      var sd = p.seeds,
        seeds = null;
      if (Array.isArray(sd) && sd.length > 0) {
        if (isVector(sd, 3)) seeds = [sd];
        else {
          for (i = 0; i < sd.length; i++)
            if (!isVector(sd[i], 3))
              throw flErr(
                "seeds",
                "Expected a point [x, y, z] or a list of such points.",
              );
          seeds = sd.slice();
        }
        if (seeds.length > FL_MAX_LINES)
          throw flErr(
            "seeds",
            "Too many seed points (limit " + FL_MAX_LINES + ").",
          );
      } else if (isReal(sd) || typeof sd === "boolean")
        throw flErr(
          "seeds",
          "Expected a point [x, y, z] or a list of such points (or leave empty).",
        );
      spec.seeds = seeds;
      if (!seeds && p.autoSeed === true && stops) {
        spec.auto = true;
        needGrid = false;
        var La = p.lines;
        spec.autoN =
          typeof La === "number" && La >= 2
            ? Math.min(200, Math.round(La))
            : Array.isArray(La)
              ? Math.min(200, Math.max(2, Math.round(La[0] * La[1])))
              : 24;
      } else if (!seeds) {
        var pl = p.seedPlane;
        if (Array.isArray(pl)) {
          if (
            !(isVector(pl, 2) || (isVector(pl, 3) && pl[2] > 0)) ||
            [1, 2, 3].indexOf(Math.abs(pl[0])) < 0 ||
            pl[0] !== Math.round(pl[0])
          ) {
            throw flErr(
              "seedPlane",
              "Expected [axis, offset] or [axis, offset, radius]: axis = \u00b11 (x), \u00b12 (y) or \u00b13 (z); the sign sets the direction of the normal, the offset is the plane position.",
            );
          }
          var k = Math.abs(pl[0]) - 1;
          if (pl[1] < rs[k][0] || pl[1] > rs[k][1])
            throw flErr(
              "seedPlane",
              "The plane lies outside the box (check the range of this axis).",
            );
          var dims = null,
            Lr = p.lines;
          if (Array.isArray(Lr)) {
            if (
              !isVector(Lr, 2) ||
              !(Lr[0] >= 1) ||
              !(Lr[1] >= 1) ||
              Lr[0] !== Math.round(Lr[0]) ||
              Lr[1] !== Math.round(Lr[1])
            )
              throw flErr("lines", t('Expected an integer N or [columns, rows].'));
            dims = Lr;
          }
          var N = dims ? dims[0] * dims[1] : isReal(p.lines) ? p.lines : 24;
          if (!(N >= 1) || N !== Math.round(N) || N > FL_MAX_LINES)
            throw flErr(
              "lines",
              "The number of lines must be an integer between 1 and " +
                FL_MAX_LINES +
                ".",
            );
          if (slice && k === slice.k)
            throw flErr(
              "seedPlane",
              "In slice mode the seed plane must be perpendicular to the slice plane (use a different axis).",
            );
          spec.plane = pl;
          spec.N = N;
          spec.dims = dims;
          spec.pattern = p.seedPattern === "rings" ? "rings" : "grid";
        } else needGrid = true;
      }
    }
    if (needGrid) {
      var cs = p.samples;
      if (!isVector(cs, 3)) throw flErr("samples", t('Expected [nx, ny, nz].'));
      for (i = 0; i < 3; i++)
        if (!(cs[i] >= 1) || cs[i] !== Math.round(cs[i]))
          throw flErr(
            "samples",
            "The sample counts must be positive integers.",
          );
      if (slice) {
        cs = cs.slice();
        cs[slice.k] = 1;
      }
      if (cs[0] * cs[1] * cs[2] > (asLines ? 1000 : 4000))
        throw flErr(
          "samples",
          "Too many samples (limit " + (asLines ? 1000 : 4000) + " in total).",
        );
      spec.counts = cs;
    }
    spec.heat = !!(slice && p.sliceHeatmap);
    spec.key = JSON.stringify([
      rs,
      asLines,
      spec.seeds,
      spec.plane,
      spec.N,
      spec.counts,
      spec.slice,
      spec.pattern,
      spec.heat,
      spec.stops,
      spec.dims,
      spec.auto,
      spec.autoN,
    ]);
    return spec;
  }
  function flRGBA(useMap, cmf, gf, out, o, mag, Fmax) {
    if (!useMap) {
      out[o] = 1;
      out[o + 1] = 1;
      out[o + 2] = 1;
      out[o + 3] = 1;
      return;
    }
    var m = Fmax > 0 ? mag / Fmax : 0;
    m = Math.max(0, Math.min(1, m));
    var w = gf(m);
    w = typeof w === "number" && isFinite(w) ? Math.max(0, Math.min(1, w)) : 0;
    var c = cmf(w);
    out[o] = c[0];
    out[o + 1] = c[1];
    out[o + 2] = c[2];
    out[o + 3] = c[3] === undefined ? 1 : c[3];
  }
  /* fork: on field lines only the cones are wanted. A cone's size is size*width, so a
     hair-thin shaft with a proportionally larger size leaves the cone alone. */
  function flHeads(g) {
    var w = g.flWidth === undefined ? 2 : g.flWidth,
      s = g.flSize === undefined ? 6 : g.flSize,
      thin = g.flCones ? 0.001 : w;
    g.select("vector").set({ width: thin, size: thin > 0 ? (s * w) / thin : s });
  }
  function flPaint(nodes, p, c) {
    var g = nodes.groupNode,
      lineN = g.select("line.fl"),
      vecN = g.select("vector"),
      res = c.res;
    var useMap = colorMaps.hasOwnProperty(p.color),
      cmf = useMap ? colorMaps[p.color].func : null;
    var gf = hasFunctionSignature(p.colorExpr, 1, 1)
      ? p.colorExpr
      : function (m) {
          return Math.sqrt(m);
        };
    var solid = useMap ? "#FFFFFF" : p.color || "#3090FF";
    var i,
      j,
      cnt = 0,
      apd,
      acd;
    var uml = useMap && !c.heat,
      solidL = c.heat ? "#1c1c1c" : solid;
    lineN.set("color", solidL);
    vecN.set("color", solidL);
    g.flCones = !c.arrowMode;
    flHeads(g);
    if (!c.arrowMode) {
      var lines = res.lines,
        H = lines.length,
        W = 2;
      for (i = 0; i < H; i++) W = Math.max(W, lines[i].M.length);
      var pts = new Float32Array(W * Math.max(H, 1) * 3),
        cols = new Float32Array(W * Math.max(H, 1) * 4);
      for (i = 0; i < H; i++) {
        var L = lines[i],
          n = L.M.length;
        for (j = 0; j < W; j++) {
          var jj = j < n ? j : n - 1,
            o3 = (i * W + j) * 3,
            o4 = (i * W + j) * 4;
          pts[o3] = L.X[3 * jj];
          pts[o3 + 1] = L.X[3 * jj + 1];
          pts[o3 + 2] = L.X[3 * jj + 2];
          flRGBA(uml, cmf, gf, cols, o4, L.M[jj], res.Fmax);
        }
      }
      g.select("matrix.lpts").set({
        data: pts,
        width: W,
        height: Math.max(H, 1),
      });
      g.select("matrix.lcols").set({
        data: cols,
        width: W,
        height: Math.max(H, 1),
      });
      lineN.set("visible", H > 0);
      /* arrowheads: K per line at equal arclength fractions */
      var K =
        p.end !== false
          ? Math.max(
              0,
              Math.min(20, Math.round(isReal(p.arrowCount) ? p.arrowCount : 2)),
            )
          : 0;
      if (H > 0) K = Math.min(K, Math.floor(4000 / H));
      var Lc = 0.03 * res.S,
        list = [];
      if (K > 0)
        for (i = 0; i < H; i++) {
          var Li = lines[i],
            nn = Li.M.length,
            cl = new Float64Array(nn);
          for (j = 1; j < nn; j++) {
            cl[j] =
              cl[j - 1] +
              Math.sqrt(
                Math.pow(Li.X[3 * j] - Li.X[3 * j - 3], 2) +
                  Math.pow(Li.X[3 * j + 1] - Li.X[3 * j - 2], 2) +
                  Math.pow(Li.X[3 * j + 2] - Li.X[3 * j - 1], 2),
              );
          }
          var tot = cl[nn - 1],
            idx = 0;
          for (var q = 0; q < K; q++) {
            var tg = ((q + 0.5) / K) * tot;
            while (idx < nn - 2 && cl[idx + 1] < tg) idx++;
            var seg = cl[idx + 1] - cl[idx],
              t = seg > 0 ? (tg - cl[idx]) / seg : 0;
            var px = Li.X[3 * idx] + t * (Li.X[3 * idx + 3] - Li.X[3 * idx]),
              py =
                Li.X[3 * idx + 1] + t * (Li.X[3 * idx + 4] - Li.X[3 * idx + 1]),
              pz =
                Li.X[3 * idx + 2] + t * (Li.X[3 * idx + 5] - Li.X[3 * idx + 2]);
            var ux = Li.X[3 * idx + 3] - Li.X[3 * idx],
              uy = Li.X[3 * idx + 4] - Li.X[3 * idx + 1],
              uz = Li.X[3 * idx + 5] - Li.X[3 * idx + 2],
              ul = Math.sqrt(ux * ux + uy * uy + uz * uz);
            if (!(ul > 0)) continue;
            ux /= ul;
            uy /= ul;
            uz /= ul;
            list.push([
              px,
              py,
              pz,
              ux,
              uy,
              uz,
              Li.M[idx] + t * (Li.M[idx + 1] - Li.M[idx]),
            ]);
          }
        }
      cnt = list.length;
      apd = new Float32Array(Math.max(cnt, 1) * 6);
      acd = new Float32Array(Math.max(cnt, 1) * 8);
      for (i = 0; i < cnt; i++) {
        var a = list[i];
        for (j = 0; j < 2; j++) {
          var s = j === 0 ? -0.5 : 0.5,
            o = (i * 2 + j) * 3;
          apd[o] = a[0] + s * Lc * a[3];
          apd[o + 1] = a[1] + s * Lc * a[4];
          apd[o + 2] = a[2] + s * Lc * a[5];
          flRGBA(uml, cmf, gf, acd, (i * 2 + j) * 4, a[6], res.Fmax);
        }
      }
    } else {
      var ar = res.arrows,
        sc = isReal(p.scale) ? p.scale : 1;
      cnt = ar.length;
      apd = new Float32Array(Math.max(cnt, 1) * 6);
      acd = new Float32Array(Math.max(cnt, 1) * 8);
      for (i = 0; i < cnt; i++) {
        var w = ar[i];
        for (j = 0; j < 2; j++) {
          var o2 = (i * 2 + j) * 3,
            f = j === 0 ? 0 : sc;
          apd[o2] = w.p[0] + f * w.v[0];
          apd[o2 + 1] = w.p[1] + f * w.v[1];
          apd[o2 + 2] = w.p[2] + f * w.v[2];
          flRGBA(uml, cmf, gf, acd, (i * 2 + j) * 4, w.m, res.Fmax);
        }
      }
      lineN.set("visible", false);
    }
    g.select("matrix.apts").set({
      data: apd,
      width: Math.max(cnt, 1),
      height: 1,
    });
    g.select("matrix.acols").set({
      data: acd,
      width: Math.max(cnt, 1),
      height: 1,
    });
    vecN.set("visible", cnt > 0);
    /* slice plane frame + faint panel */
    var fr = g.select("line.sframe"),
      pn = g.select("surface.spanel");
    if (c.slice && p.sliceFrame !== false) {
      var k = c.slice.k,
        u = [1, 0, 0][k],
        v = [2, 2, 1][k],
        R = c.ranges,
        d = c.slice.d;
      function P(a, b) {
        var q = [0, 0, 0];
        q[k] = d;
        q[u] = a;
        q[v] = b;
        return q;
      }
      var q0 = P(R[u][0], R[v][0]),
        q1 = P(R[u][1], R[v][0]),
        q2 = P(R[u][1], R[v][1]),
        q3 = P(R[u][0], R[v][1]);
      g.select("matrix.fpts").set({
        data: new Float32Array([].concat(q0, q1, q2, q3, q0)),
        width: 5,
        height: 1,
      });
      g.select("matrix.ppts").set({
        data: new Float32Array([].concat(q0, q1, q3, q2)),
        width: 2,
        height: 2,
      });
      var hn = g.select("surface.sheat");
      if (c.heat) {
        var H = c.heat,
          GG = H.G,
          hc = new Float32Array(GG * GG * 4),
          sol = [1, 1, 1];
        if (!useMap && /^#[0-9a-fA-F]{6}$/.test(p.color || "")) {
          sol = [
            parseInt(p.color.substr(1, 2), 16) / 255,
            parseInt(p.color.substr(3, 2), 16) / 255,
            parseInt(p.color.substr(5, 2), 16) / 255,
          ];
        }
        for (var hi = 0; hi < GG * GG; hi++) {
          if (useMap) flRGBA(true, cmf, gf, hc, hi * 4, H.mag[hi], H.Fmax);
          else {
            var mm = H.Fmax > 0 ? H.mag[hi] / H.Fmax : 0,
              ww = gf(Math.max(0, Math.min(1, mm)));
            hc[hi * 4] = sol[0];
            hc[hi * 4 + 1] = sol[1];
            hc[hi * 4 + 2] = sol[2];
            hc[hi * 4 + 3] =
              typeof ww === "number" && isFinite(ww)
                ? Math.max(0, Math.min(1, ww))
                : 0;
          }
        }
        g.select("matrix.hpts").set({
          data: H.pts,
          width: GG,
          height: GG,
        });
        g.select("matrix.hcols").set({
          data: hc,
          width: GG,
          height: GG,
        });
        hn.set("visible", true);
        pn.set("visible", false);
      } else {
        hn.set("visible", false);
        pn.set("visible", true);
      }
      pn.set("color", solid === "#FFFFFF" ? "#808080" : solid);
      fr.set("color", solid === "#FFFFFF" ? "#808080" : solid);
      fr.set("visible", true);
    } else {
      fr.set("visible", false);
      pn.set("visible", false);
      g.select("surface.sheat").set("visible", false);
    }
  }
  return class extends AbstractMBC {
    constructor(e) {
      super(e);
      var r = this;
      r.dataNodeNames = ["matrix"];
      r.renderNodeNames = ["line", "vector"];
      r.cache = null;
      r.paintKey = null;
      r.hide = function (nodes) {
        r.paintKey = null;
        nodes.groupNode.select("line.fl").set("visible", false);
        nodes.groupNode.select("vector").set("visible", false);
        nodes.groupNode.select(".sframe").set("visible", false);
        nodes.groupNode.select(".spanel").set("visible", false);
        nodes.groupNode.select(".sheat").set("visible", false);
      };
      r.compute = function (p) {
        var spec = flRead(p);
        if (!spec) return null;
        var c = r.cache;
        if (c && c.fn === p.expr && c.key === spec.key) return c;
        if (
          c &&
          !r.force &&
          r.lastDur > 90 &&
          Date.now() - r.lastEnd < Math.min(900, 2 * r.lastDur)
        ) {
          r.stale = true;
          return c;
        }
        c = {
          fn: p.expr,
          key: spec.key,
          res: null,
          err: null,
          arrowMode: spec.arrows,
          slice: spec.slice,
          ranges: [spec.rx, spec.ry, spec.rz],
        };
        var t0 = Date.now();
        try {
          c.res = spec.arrows ? flBuildArrows(spec) : flBuild(spec);
          if (spec.heat) c.heat = flBuildHeat(spec);
        } catch (err) {
          c.err = err;
        }
        flLog(
          c.err
            ? "build failed: " + c.err.message
            : "built " +
                (spec.arrows
                  ? c.res.arrows.length + " arrows"
                  : c.res.lines.length + " lines") +
                " in " +
                (Date.now() - t0) +
                " ms",
        );
        r.cache = c;
        r.lastDur = Date.now() - t0;
        r.lastEnd = Date.now();
        return c;
      };
      r.run = function (nodes, p, name) {
        var c,
          err = null;
        r.latest = {
          nodes: nodes,
          p: p,
        };
        try {
          c = r.compute(p);
        } catch (e2) {
          err = e2;
        }
        if (r.stale) {
          r.stale = false;
          if (!r.timer)
            r.timer = setTimeout(
              function () {
                r.timer = null;
                r.force = true;
                try {
                  r.run(r.latest.nodes, r.latest.p, "slice");
                } catch (e3) {}
                r.force = false;
              },
              Math.min(900, 2 * r.lastDur) + 30,
            );
        }
        if (!err && c && c.err) err = c.err;
        if (err) {
          flLog("error for " + name + ": " + err.message);
          r.hide(nodes);
          if ((err.prop || "expr") === name || name === "expr") throw err;
          return;
        }
        if (!c) return;
        if (!c.arrowMode && c.res.lines.length === 0) {
          r.hide(nodes);
          if (name === "expr")
            throw new Error(
              "No field line could be traced. The seed points are outside the box, or the field is zero or undefined there.",
            );
          return;
        }
        var pk = r.paintKey;
        if (
          pk &&
          pk[0] === c &&
          pk[1] === p.color &&
          pk[2] === p.colorExpr &&
          pk[3] === p.end &&
          pk[4] === p.arrowCount &&
          pk[5] === p.scale &&
          pk[6] === p.sliceFrame
        )
          return;
        flPaint(nodes, p, c);
        r.paintKey = [
          c,
          p.color,
          p.colorExpr,
          p.end,
          p.arrowCount,
          p.scale,
          p.sliceFrame,
        ];
      };
      var run = r.run;
      var plain = function (name, validate) {
        return function (nodes, props) {
          if (validate) validate(props);
          run(nodes, props, name);
        };
      };
      r.handlers = {
        ...universalHandlers,
        expr: plain("expr", function (p) {
          validateFunctionSignature(p.expr, 3, 3);
        }),
        rangeX: plain("rangeX", function (p) {
          validateVector(p.rangeX, 2);
        }),
        rangeY: plain("rangeY", function (p) {
          validateVector(p.rangeY, 2);
        }),
        rangeZ: plain("rangeZ", function (p) {
          validateVector(p.rangeZ, 2);
        }),
        samples: plain("samples"),
        lines: plain("lines"),
        seedPlane: plain("seedPlane"),
        stopSpheres: plain("stopSpheres"),
        autoSeed: plain("autoSeed"),
        seedPattern: plain("seedPattern"),
        sliceHeatmap: plain("sliceHeatmap"),
        slice: plain("slice"),
        sliceFrame: plain("sliceFrame"),
        seeds: plain("seeds"),
        scale: plain("scale", function (p) {
          validateReal(p.scale);
        }),
        fieldLines: plain("fieldLines"),
        end: plain("end"),
        arrowCount: plain("arrowCount", function (p) {
          validateReal(p.arrowCount);
        }),
        color: plain("color"),
        colorExpr: plain("colorExpr", function (p) {
          if (colorMaps.hasOwnProperty(p.color))
            validateFunctionSignature(p.colorExpr, 1, 1);
        }),
        width: function (nodes, p) {
          validateReal(p.width);
          nodes.groupNode.select("line.fl").set("width", p.width);
          nodes.groupNode.flWidth = p.width;
          flHeads(nodes.groupNode);
        },
        size: function (nodes, p) {
          validateReal(p.size);
          nodes.groupNode.flSize = p.size;
          flHeads(nodes.groupNode);
        },
      };
      r.mathboxRender = function (parent) {
        var id = "flv" + ++flUid,
          group = parent.group({
            classes: ["vector-field"],
          });
        group.matrix({
          id: id + "p",
          classes: ["lpts"],
          channels: 3,
          items: 1,
          width: 2,
          height: 1,
          live: !1,
        });
        group.matrix({
          id: id + "c",
          classes: ["lcols"],
          channels: 4,
          items: 1,
          width: 2,
          height: 1,
          live: !1,
        });
        group.line({
          classes: ["fl"],
          points: "#" + id + "p",
          colors: "#" + id + "c",
          color: "#FFFFFF",
          width: 2,
          zBias: 3,
        });
        group.matrix({
          id: id + "fp",
          classes: ["fpts"],
          channels: 3,
          items: 1,
          width: 5,
          height: 1,
          live: !1,
        });
        group.matrix({
          id: id + "pp",
          classes: ["ppts"],
          channels: 3,
          items: 1,
          width: 2,
          height: 2,
          live: !1,
        });
        group.surface({
          classes: ["spanel"],
          points: "#" + id + "pp",
          color: "#808080",
          opacity: 0.08,
          shaded: !1,
          zWrite: !1,
          visible: !1,
        });
        group.matrix({
          id: id + "hp",
          classes: ["hpts"],
          channels: 3,
          items: 1,
          width: 2,
          height: 2,
          live: !1,
        });
        group.matrix({
          id: id + "hc",
          classes: ["hcols"],
          channels: 4,
          items: 1,
          width: 2,
          height: 2,
          live: !1,
        });
        group.surface({
          classes: ["sheat"],
          points: "#" + id + "hp",
          colors: "#" + id + "hc",
          color: "#FFFFFF",
          opacity: 0.9,
          shaded: !1,
          zWrite: !1,
          visible: !1,
        });
        group.line({
          classes: ["sframe"],
          points: "#" + id + "fp",
          color: "#808080",
          width: 1.5,
          zBias: 2,
          visible: !1,
        });
        group.matrix({
          id: id + "ap",
          classes: ["apts"],
          channels: 3,
          items: 2,
          width: 1,
          height: 1,
          live: !1,
        });
        group.matrix({
          id: id + "ac",
          classes: ["acols"],
          channels: 4,
          items: 2,
          width: 1,
          height: 1,
          live: !1,
        });
        group.vector({
          points: "#" + id + "ap",
          colors: "#" + id + "ac",
          color: "#FFFFFF",
          width: 2,
          size: 6,
          end: !0,
          zBias: 3,
        });
        return group;
      };
      return r;
    }
  };
})();
