import { t } from 'fork/i18n'
import React from "react";
import { Icon } from "antd";
import store from "store/index";
import idGenerator from "constants/idGenerator";
import { createMathObject } from "containers/MathObjects/actions";

export function mathInsertMatrix3() {
  var el = document.querySelector(".mq-editable-field.mq-focused");
  if (!el) return false;
  try {
    var f = window.MathQuill.getInterface(2)(el);
    if (f && f.cmd) {
      f.cmd("\\matrix");
      f.focus();
      return true;
    }
  } catch (err) {}
  return false;
}
document.addEventListener(
  "keydown",
  function(ev) {
    if (
      (ev.ctrlKey || ev.metaKey) &&
      !ev.shiftKey &&
      !ev.altKey &&
      (ev.code === "KeyM" || ev.key === "m" || ev.key === "M")
    ) {
      if (mathInsertMatrix3()) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    }
  },
  true
);
export function mathAddSliderFor(name) {
  var st = store.getState(),
    tree = st.sortableTree,
    ao = st.activeObject,
    folder = null,
    idx = -1;
  if (ao) {
    Object.keys(tree).forEach(function(k) {
      if (
        k !== "root" &&
        k !== "setup" &&
        k !== "cameraFolder" &&
        k !== "axes" &&
        Array.isArray(tree[k]) &&
        tree[k].indexOf(ao) >= 0
      ) {
        folder = k;
        idx = tree[k].indexOf(ao);
      }
    });
  }
  if (!folder) {
    folder = tree.root[tree.root.length - 1];
    idx = tree[folder].length;
  }
  var id = idGenerator.next();
  store.dispatch(
    createMathObject(id, "VARIABLE_SLIDER", folder, idx, {
      name: name,
      min: "-5",
      max: "5"
    })
  );
  store.dispatch({ type: "SET_SLIDER_VALUE", payload: { id: id, value: 1 } });
}
export function mathSliderOffer(msg) {
  var m = /Undefined symbol ([^\s]+)/.exec(String(msg || ""));
  if (!m) return null;
  var nm = m[1];
  return React.createElement(
    "div",
    { style: { marginTop: "4px" } },
    React.createElement(
      "a",
      {
        onMouseDown: function(ev) {
          ev.preventDefault();
          ev.stopPropagation();
          mathAddSliderFor(nm);
        },
        style: {
          color: "#91d5ff",
          cursor: "pointer",
          textDecoration: "underline"
        }
      },
      t("Add slider for") + " " + nm
    )
  );
}
export function mathInsertCol3() {
  var el = document.querySelector(".mq-editable-field.mq-focused");
  if (!el) return false;
  try {
    var f = window.MathQuill.getInterface(2)(el);
    if (f && f.cmd) {
      f.cmd("\\matrixcol");
      f.focus();
      return true;
    }
  } catch (err) {}
  return false;
}
export function mathInsertCross() {
  var el = document.querySelector(".mq-editable-field.mq-focused");
  if (!el) return false;
  try {
    var f = window.MathQuill.getInterface(2)(el);
    if (f && f.cmd) {
      f.cmd("\\times");
      f.focus();
      return true;
    }
  } catch (err) {}
  return false;
}
export function mathInsertIndex() {
  var el = document.querySelector(".mq-editable-field.mq-focused");
  if (!el) return false;
  var f = window.MathQuill.getInterface(2)(el);
  f.typedText("_");
  f.focus();
  return true;
}
