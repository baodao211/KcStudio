import { useEffect, useRef } from "react";
import * as Blockly from "blockly/core";
import { kcbotToolbox } from "./kcbotBlocks";
import { generateKcbotCode } from "./kcbotGenerator";
import type { KcbotWorkspaceState } from "../editor/project";
import "./blocks.css";

function createStarterWorkspace(workspace: Blockly.WorkspaceSvg) {
  const setup = workspace.newBlock("kcbot_program_setup");
  const loop = workspace.newBlock("kcbot_program_loop");
  const led = workspace.newBlock("kcbot_led");
  const wait = workspace.newBlock("controls_delay");
  const time = workspace.newBlock("math_number");
  time.setFieldValue("500", "NUM");
  setup.initSvg(); setup.render(); setup.moveBy(40, 35);
  loop.initSvg(); loop.render(); loop.moveBy(40, 155);
  led.initSvg(); led.render();
  wait.initSvg(); wait.render();
  time.initSvg(); time.render();
  setup.setDeletable(false); loop.setDeletable(false);
  loop.getInput("DO")?.connection?.connect(led.previousConnection!);
  led.nextConnection?.connect(wait.previousConnection!);
  wait.getInput("TIME")?.connection?.connect(time.outputConnection!);
  Blockly.svgResize(workspace);
}

export function BlocksWorkspace({ workspaceState, onWorkspaceChange, onCodeChange }: {
  workspaceState: KcbotWorkspaceState | null;
  onWorkspaceChange: (state: KcbotWorkspaceState) => void;
  onCodeChange: (code: string, changed: boolean) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const stateAtMount = useRef(workspaceState);
  const callbacks = useRef({ onWorkspaceChange, onCodeChange });
  callbacks.current = { onWorkspaceChange, onCodeChange };

  useEffect(() => {
    if (!host.current) return;
    const workspace = Blockly.inject(host.current, {
      toolbox: kcbotToolbox,
      theme: Blockly.Themes.Classic,
      renderer: "zelos",
      trashcan: true,
      zoom: { controls: true, wheel: true, startScale: 0.9, maxScale: 1.4, minScale: 0.5 },
    });
    if (stateAtMount.current) Blockly.serialization.workspaces.load(stateAtMount.current, workspace);
    else createStarterWorkspace(workspace);
    const update = (event: Blockly.Events.Abstract) => {
      if (event.isUiEvent) return;
      callbacks.current.onWorkspaceChange(Blockly.serialization.workspaces.save(workspace));
      callbacks.current.onCodeChange(generateKcbotCode(workspace), true);
    };
    workspace.addChangeListener(update);
    callbacks.current.onWorkspaceChange(Blockly.serialization.workspaces.save(workspace));
    callbacks.current.onCodeChange(generateKcbotCode(workspace), false);
    const observer = new ResizeObserver(() => Blockly.svgResize(workspace));
    observer.observe(host.current);
    return () => { observer.disconnect(); workspace.dispose(); };
  }, []);

  return <div ref={host} className="blockly-host min-h-0 flex-1 overflow-hidden" aria-label="KCBot visual programming workspace" />;
}
