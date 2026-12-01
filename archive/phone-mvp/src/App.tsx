import PhoneFrame from "./components/PhoneFrame";
import Header from "./components/Header";
import ScenarioSelector from "./components/ScenarioSelector";
import BottomNav from "./components/BottomNav";

import DashboardView from "./components/views/DashboardView";
import SocialPostView from "./components/views/SocialPostView";
import GMBPostView from "./components/views/GMBPostView";
import CampaignView from "./components/views/CampaignView";
import ReviewsView from "./components/views/ReviewsView";

import { useScenarioStore } from "./store/useScenarioStore";
import type { ScenarioId } from "./store/useScenarioStore";
import './styles/App.css'

const App = () => {
  const currentScenario = useScenarioStore((s) => s.currentScenario);

  const renderView = (scenario: ScenarioId) => {
    switch (scenario) {
      case "dashboard":
        return <DashboardView />;
      case "social":
        return <SocialPostView />;
      case "gmb":
        return <GMBPostView />;
      case "campaign":
        return <CampaignView />;
      case "reviews":
        return <ReviewsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100">
      <PhoneFrame>
        <div className="flex h-full flex-col">
          <Header />
          <ScenarioSelector />
          <div className="flex-1 overflow-hidden">
            {renderView(currentScenario)}
          </div>
          <BottomNav />
        </div>
      </PhoneFrame>
    </div>
  );
};

export default App;
