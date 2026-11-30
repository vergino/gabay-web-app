import { useCallback, useState } from "react";
import { useStore, actions } from "./lib/store.js";
import { findDest } from "./data/network.js";
import { useTheme } from "./lib/theme.js";
import LoginScreen from "./screens/LoginScreen.jsx";
import HomeScreen from "./screens/HomeScreen.jsx";
import RoutePlannerScreen from "./screens/RoutePlannerScreen.jsx";
import AiChatScreen from "./screens/AiChatScreen.jsx";
import ReportsScreen from "./screens/ReportsScreen.jsx";
import ProfileScreen from "./screens/ProfileScreen.jsx";

const TABS = ["Map", "Route", "AI", "Reports", "Profile"];

export default function App() {
  const { userName } = useStore();
  useTheme();
  const [tab, setTab] = useState(0);
  const [request, setRequest] = useState({ dest: null, n: 0 });
  const [navigation, setNavigation] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  const onPlan = useCallback(text => {
    setRequest(r => ({ dest: findDest(text) ?? text, n: r.n + 1 }));
    setTab(1);
  }, []);
  const startNavigation = route => { setNavigation(route); setStepIndex(0); setTab(0); };
  const endTrip = () => {
    if (navigation) actions.addTrip({ dest: navigation.destination.name, distanceKm: navigation.distanceKm, minutes: navigation.durationMin, fare: null, rating: null });
    setNavigation(null);
    setStepIndex(0);
    setTab(0);
  };
  if (!userName) return <LoginScreen />;
  return <div className="app"><main>
    <section hidden={tab !== 0}><HomeScreen active={tab === 0} onPlan={onPlan} navigation={navigation} stepIndex={stepIndex} onNextStep={setStepIndex} onEndTrip={endTrip} /></section>
    {tab === 1 && <section><RoutePlannerScreen request={request} onStart={startNavigation} /></section>}
    {tab === 2 && <section><AiChatScreen /></section>}
    {tab === 3 && <section><ReportsScreen /></section>}
    {tab === 4 && <section><ProfileScreen /></section>}
  </main><nav className="tabs" aria-label="Main navigation">{TABS.map((label, i) => <button key={label} className={tab === i ? "tab active" : "tab"} onClick={() => setTab(i)} aria-current={tab === i ? "page" : undefined}>{label}</button>)}</nav></div>;
}
