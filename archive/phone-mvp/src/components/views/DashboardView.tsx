const DashboardView = () => (
  <div className="dashboard">
    <div className="welcome-card">
      <h2>Today&apos;s performance</h2>
      <p>Your location is trending up this week.</p>
    </div>

    <div className="kpi-grid">
      <div className="kpi-card">
        <div className="kpi-label">Calls</div>
        <div className="kpi-value">124</div>
        <div className="kpi-change positive">+18%</div>
      </div>
      {/* more kpi-card */}
    </div>

    <div className="section-title">Recommended actions</div>
    <div className="suggestion-card">
      <div className="suggestion-icon">💡</div>
      <div className="suggestion-content">
        <h4>Boost GMB listing</h4>
        <p>Add 3 new photos and a limited-time offer.</p>
      </div>
    </div>
  </div>
);

export default DashboardView;