import * as Blockly from "blockly/core";
import "blockly/blocks";
import { digitalPinOptions, kcbotConfig } from "./blocksConfig";

export const kcbotToolbox = {
  kind: "categoryToolbox",
  contents: [
    { kind: "category", name: "Program", colour: "#8957e5", contents: [{ kind: "block", type: "kcbot_program_setup" }, { kind: "block", type: "kcbot_program_loop" }] },
    { kind: "category", name: "Motion", colour: "#238636", contents: [{ kind: "block", type: "kcbot_drive" }, { kind: "block", type: "kcbot_motor_speeds" }, { kind: "block", type: "kcbot_stop" }] },
    { kind: "category", name: "Sensors & actuators", colour: "#db6d28", contents: [{ kind: "block", type: "kcbot_servo" }, { kind: "block", type: "kcbot_ultrasonic" }, { kind: "block", type: "kcbot_led" }] },
    { kind: "category", name: "Control", colour: "#1f6feb", contents: [{ kind: "block", type: "controls_delay" }, { kind: "block", type: "controls_repeat_ext" }, { kind: "block", type: "controls_if" }] },
    { kind: "category", name: "Logic", colour: "#a371f7", contents: [{ kind: "block", type: "logic_compare" }, { kind: "block", type: "logic_operation" }, { kind: "block", type: "logic_boolean" }] },
    { kind: "category", name: "Math", colour: "#3fb950", contents: [{ kind: "block", type: "math_number" }, { kind: "block", type: "math_arithmetic" }] },
  ],
};

Blockly.Blocks["kcbot_program_setup"] = {
  init() {
    this.appendDummyInput().appendField("When KCBot starts (setup)");
    this.appendStatementInput("DO");
    this.setColour("#8957e5");
    this.setTooltip("Blocks here run once when KCBot starts.");
  },
};

Blockly.Blocks["kcbot_program_loop"] = {
  init() {
    this.appendDummyInput().appendField("Repeat forever (loop)");
    this.appendStatementInput("DO");
    this.setColour("#8957e5");
    this.setTooltip("Blocks here repeat while KCBot is running.");
  },
};

Blockly.Blocks["kcbot_drive"] = {
  init() {
    this.appendValueInput("SPEED").setCheck("Number").appendField("Drive").appendField(new Blockly.FieldDropdown([["Forward", "0"], ["Backward", "1"], ["Turn left", "2"], ["Turn right", "3"]]), "DIRECTION").appendField("at speed (0–255)");
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setColour("#238636");
    this.setTooltip("Drive both motors in the selected direction.");
  },
};

Blockly.Blocks["kcbot_motor_speeds"] = {
  init() {
    this.appendValueInput("LEFT").setCheck("Number").appendField("Set motor speeds · Left");
    this.appendValueInput("RIGHT").setCheck("Number").appendField("Right");
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setColour("#238636");
    this.setTooltip("Set each motor speed from -255 (reverse) to 255 (forward).");
  },
};

Blockly.Blocks["kcbot_stop"] = {
  init() {
    this.appendDummyInput().appendField("Stop motors");
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setColour("#238636");
    this.setTooltip("Stop both motors.");
  },
};

Blockly.Blocks["kcbot_servo"] = {
  init() {
    this.appendValueInput("ANGLE").setCheck("Number").appendField("Set servo on pin").appendField(new Blockly.FieldDropdown(digitalPinOptions), "PIN").appendField("to angle (0–180°)");
    this.setFieldValue(String(kcbotConfig.servoPins[0]), "PIN");
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setColour("#db6d28");
    this.setTooltip("Move a servo to an angle from 0 to 180 degrees.");
  },
};

Blockly.Blocks["kcbot_ultrasonic"] = {
  init() {
    this.appendDummyInput().appendField("Ultrasonic distance · Trig").appendField(new Blockly.FieldDropdown(digitalPinOptions), "TRIG").appendField("Echo").appendField(new Blockly.FieldDropdown(digitalPinOptions), "ECHO");
    this.setFieldValue(String(kcbotConfig.ultrasonicPins.trig), "TRIG");
    this.setFieldValue(String(kcbotConfig.ultrasonicPins.echo), "ECHO");
    this.setOutput(true, "Number");
    this.setColour("#db6d28");
    this.setTooltip("Read distance in centimeters from an ultrasonic sensor.");
  },
};

Blockly.Blocks["kcbot_led"] = {
  init() {
    this.appendDummyInput().appendField("Set built-in LED").appendField(new Blockly.FieldDropdown([["ON", "HIGH"], ["OFF", "LOW"]]), "STATE");
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setColour("#db6d28");
    this.setTooltip("Turn the built-in LED on or off.");
  },
};
