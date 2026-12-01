// import type { Scenario, ScenarioId } from "../store/useScenarioStore";
// import type { Scenario } from "../store/useScenarioStore";
import { useScenarioStore } from "../store/useScenarioStore";

// interface ScenarioSelectorProps {
//   compact?: boolean;
// }

// const ScenarioSelector = ({ compact }: ScenarioSelectorProps) => {
//   const { scenarios, currentScenario, setScenario } = useScenarioStore();
const ScenarioSelector = () => {
  const { scenarios, setScenario } = useScenarioStore();
  return (
    <section className="scenario-selector">
      <h2>What do you want to do?</h2>
      <div className="scenario-grid">
        {scenarios.map((s) => (
          <button
            key={s.id}
            type="button"
            className="scenario-btn"
            onClick={() => setScenario(s.id)}
          >
            <div className="scenario-icon">
              {/* icon, e.g. emoji from s.id */}
              📊
            </div>
            <div className="scenario-content">
              <h3>{s.label}</h3>
              <p>Short description here</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};

export default ScenarioSelector;
