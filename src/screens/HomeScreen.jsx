import { useState } from "react";
import GabayMap from "../components/GabayMap.jsx";
import { destinations } from "../data/network.js";
import { useTheme } from "../lib/theme.js";

export default function HomeScreen({ active, onPlan, navigation, stepIndex, onNextStep, onEndTrip }) {
  const [query, setQuery] = useState("");
  const { resolved, toggle } = useTheme();
  const submit = (event) => { event.preventDefault(); if (query.trim()) onPlan(query.trim()); };
  const currentStep = navigation?.steps?.[Math.min(stepIndex, Math.max(0, navigation.steps.length - 1))];
  const nextStep = () => onNextStep(Math.min(stepIndex + 1, Math.max(0, navigation.steps.length - 1)));
  return <div className="home">
    <form className="search" onSubmit={submit}>
      <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Where do you want to go?" aria-label="Destination" />
      <button className="btn small" type="submit">Go</button>
      <button type="button" className="btn small secondary theme-toggle" onClick={toggle} aria-label="Toggle theme">{resolved === "dark" ? "Dark" : "Light"}</button>
    </form>
    {!navigation && <><h4 className="h">Usual places</h4><div className="chips scroll-x">
      {destinations.map(place => <button key={place.id} className="chip" onClick={() => onPlan(place.name)}>{place.shortName}</button>)}
    </div></>}
    {navigation && <div className="nav-guidance">
      <div className="nav-top"><span className="nav-turn" aria-hidden="true">↗</span><div className="grow"><span className="small">{stepIndex === 0 ? "UP NEXT" : "CONTINUE"}</span><strong>{currentStep?.instruction || `Continue to ${navigation.destination.name}`}</strong><span className="small">{currentStep ? `${Math.round(currentStep.distance)} m` : "Route guidance"}</span></div><div className="nav-eta"><strong>{navigation.durationMin}</strong><span>min</span></div></div>
      <div className="nav-bottom"><span>{navigation.destination.name} · {navigation.distanceKm.toFixed(1)} km</span><div className="row"><button className="link" onClick={nextStep} disabled={stepIndex >= navigation.steps.length - 1}>Next step</button><button className="link end-nav" onClick={onEndTrip}>End</button></div></div>
    </div>}
    <div className="map-wrap"><GabayMap active={active} route={navigation} onStopSelect={!navigation ? place => onPlan(place.name) : undefined} />
      <div className="map-attribution">© OpenStreetMap contributors</div>
    </div>
    {!navigation && <><h4 className="h">Plan your trip</h4><p className="muted small home-hint">Use the Route tab to enter an address, use your current location, or tap a point on the map.</p></>}
  </div>;
}
