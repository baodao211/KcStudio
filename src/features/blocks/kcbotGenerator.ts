import * as Blockly from "blockly/core";
import type { Workspace } from "blockly/core";
import { kcbotConfig } from "./blocksConfig";
import "./kcbotBlocks";

const ORDER_ATOMIC = 0;
const ORDER_MULTIPLICATIVE = 5;
const ORDER_ADDITIVE = 6;
const ORDER_RELATIONAL = 8;
const ORDER_LOGICAL_AND = 13;
const ORDER_LOGICAL_OR = 14;

const generator = new Blockly.CodeGenerator("KCBot Arduino C++");
const value = (block: Blockly.Block, name: string, fallback = "0") => generator.valueToCode(block, name, ORDER_ATOMIC) || fallback;
const statement = (block: Blockly.Block, name: string) => generator.statementToCode(block, name);

generator.forBlock["kcbot_drive"] = (block) => `${kcbotConfig.motorInstance}.run(${block.getFieldValue("DIRECTION")}, constrain(${value(block, "SPEED")}, 0, ${kcbotConfig.motorSpeedMax}));\n`;
generator.forBlock["kcbot_motor_speeds"] = (block) => `${kcbotConfig.motorInstance}.tien(${kcbotConfig.leftMotorChannel}, constrain(${value(block, "LEFT")}, ${kcbotConfig.motorSpeedMin}, ${kcbotConfig.motorSpeedMax}));\n${kcbotConfig.motorInstance}.tien(${kcbotConfig.rightMotorChannel}, constrain(${value(block, "RIGHT")}, ${kcbotConfig.motorSpeedMin}, ${kcbotConfig.motorSpeedMax}));\n`;
generator.forBlock["kcbot_stop"] = () => `${kcbotConfig.motorInstance}.stop();\n`;
generator.forBlock["kcbot_servo"] = (block) => `servo${block.getFieldValue("PIN")}.write(constrain(${value(block, "ANGLE")}, 0, 180));\n`;
generator.forBlock["kcbot_ultrasonic"] = (block) => [`readUltrasonicCm(${block.getFieldValue("TRIG")}, ${block.getFieldValue("ECHO")})`, ORDER_ATOMIC];
generator.forBlock["kcbot_led"] = (block) => `digitalWrite(${kcbotConfig.statusLedPin}, ${block.getFieldValue("STATE")});\n`;
generator.forBlock["controls_if"] = (block) => {
  let code = "";
  for (let i = 0; block.getInput(`IF${i}`); i++) {
    code += `${i ? " else " : ""}if (${value(block, `IF${i}`, "false")}) {\n${statement(block, `DO${i}`)}}`;
  }
  if (block.getInput("ELSE")) code += ` else {\n${statement(block, "ELSE")}}`;
  return `${code}\n`;
};
generator.forBlock["controls_repeat_ext"] = (block) => `for (int count = 0; count < ${value(block, "TIMES")}; count++) {\n${statement(block, "DO")}}\n`;
generator.forBlock["math_number"] = (block) => [String(block.getFieldValue("NUM")), ORDER_ATOMIC];
generator.forBlock["logic_boolean"] = (block) => [block.getFieldValue("BOOL") === "TRUE" ? "true" : "false", ORDER_ATOMIC];
generator.forBlock["logic_compare"] = (block) => {
  const operators: Record<string, string> = { EQ: "==", NEQ: "!=", LT: "<", LTE: "<=", GT: ">", GTE: ">=" };
  return [`${value(block, "A")} ${operators[String(block.getFieldValue("OP"))] ?? "=="} ${value(block, "B")}`, ORDER_RELATIONAL];
};
generator.forBlock["logic_operation"] = (block) => [`${value(block, "A", "false")} ${block.getFieldValue("OP") === "AND" ? "&&" : "||"} ${value(block, "B", "false")}`, block.getFieldValue("OP") === "AND" ? ORDER_LOGICAL_AND : ORDER_LOGICAL_OR];
generator.forBlock["math_arithmetic"] = (block) => {
  const operators: Record<string, string> = { ADD: "+", MINUS: "-", MULTIPLY: "*", DIVIDE: "/" };
  const op = String(block.getFieldValue("OP"));
  return [`${value(block, "A")} ${operators[op] ?? "+"} ${value(block, "B")}`, ["MULTIPLY", "DIVIDE"].includes(op) ? ORDER_MULTIPLICATIVE : ORDER_ADDITIVE];
};
generator.forBlock["controls_delay"] = (block) => `delay(${value(block, "TIME")});\n`;

Blockly.Blocks["controls_delay"] = {
  init() {
    this.appendValueInput("TIME").setCheck("Number").appendField("Wait (ms)");
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setColour("#1f6feb");
    this.setTooltip("Pause for the given number of milliseconds.");
  },
};

export function generateKcbotCode(workspace: Workspace): string {
  const blocks = workspace.getAllBlocks(false);
  const types = new Set(blocks.map((block) => block.type));
  const hasMotor = ["kcbot_drive", "kcbot_motor_speeds", "kcbot_stop"].some((type) => types.has(type));
  const servoPins = [...new Set(blocks.filter((block) => block.type === "kcbot_servo").map((block) => block.getFieldValue("PIN")))];

  generator.init(workspace);
  const setup = workspace.getBlocksByType("kcbot_program_setup", false).map((block) => statement(block, "DO")).join("");
  const loop = workspace.getBlocksByType("kcbot_program_loop", false).map((block) => statement(block, "DO")).join("");
  const definitions = [
    hasMotor ? `#include <${kcbotConfig.header}>` : "",
    servoPins.length ? "#include <Servo.h>" : "",
    hasMotor ? `kmotor ${kcbotConfig.motorInstance}(true);` : "",
    ...servoPins.map((pin) => `Servo servo${pin};`),
    types.has("kcbot_ultrasonic") ? "long readUltrasonicCm(int trig, int echo) {\n  pinMode(trig, OUTPUT);\n  digitalWrite(trig, LOW);\n  delayMicroseconds(2);\n  digitalWrite(trig, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(trig, LOW);\n  pinMode(echo, INPUT);\n  return pulseIn(echo, HIGH, 30000) / 58;\n}" : "",
  ].filter(Boolean).join("\n");
  const setupInit = [
    hasMotor ? `  ${kcbotConfig.motorInstance}.cauhinh();\n  ${kcbotConfig.motorInstance}.stop();` : "",
    ...servoPins.map((pin) => `  servo${pin}.attach(${pin});`),
    types.has("kcbot_led") ? `  pinMode(${kcbotConfig.statusLedPin}, OUTPUT);` : "",
  ].filter(Boolean).join("\n");
  const functions = `void setup() {${setupInit ? `\n${setupInit}\n` : "\n"}${setup}}\n\nvoid loop() {\n${loop}}`;
  const body = generator.finish(functions);
  return definitions ? `${definitions}\n\n${body}` : body;
}
