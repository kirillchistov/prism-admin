import { useScenarioStore } from "../store/useScenarioStore";
import type { ScenarioId } from "../store/useScenarioStore"
const BottomNav = () => {
  const { currentScenario, setScenario } = useScenarioStore();

  const items: { id: ScenarioId; label: string; icon: string }[] = [
    { id: "dashboard", label: "Home", icon: "🏠" },
    { id: "social", label: "Social", icon: "📱" },
    { id: "gmb", label: "GMB", icon: "📍" },
    { id: "campaign", label: "Campaign", icon: "🚀" },
    { id: "reviews", label: "Reviews", icon: "⭐" },
  ];
  return (
    <nav className="bottom-nav">
      {items.map((item) => (
        <div
          key={item.id}
          className={
            "nav-item" + (item.id === currentScenario ? " active" : "")
          }
          onClick={() => setScenario(item.id)}
        >
          <span className="nav-icon">{item.icon}</span>
          <span className="nav-label">{item.label}</span>
        </div>
      ))}
    </nav>
  );
};

export default BottomNav;