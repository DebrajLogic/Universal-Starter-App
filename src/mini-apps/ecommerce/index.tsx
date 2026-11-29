// Standard mini-app entry. Keep the account cleanup hook registered when this
// entry replaces the legacy app.tsx in the generated mini-app registry.
import "./account_cleanup";

export { default } from "./migration";
