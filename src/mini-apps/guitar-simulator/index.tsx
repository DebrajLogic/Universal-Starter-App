import { GuitarPlaygroundView } from "./views/playground/GuitarPlaygroundView";

// SA-GS-MINI-APP-ENTRY — Give MainApp one clean entry point for the guitar and MIDI workspace.
export default function GuitarSimulatorApp() {
  return <GuitarPlaygroundView />;
}
