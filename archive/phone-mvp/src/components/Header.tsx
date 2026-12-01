const Header = () => {
  return (
    <header className="flex items-center justify-between px-4 py-3 header">
      <div>
        <div className="logo">
          <div className="logo-icon">AI</div>
          <span>Local Biz Assistant</span>
        </div> 
      </div>
      <div className="h-8 w-8 rounded-full bg-linear-to-tr from-indigo-500 to-sky-400 text-xs font-semibold text-white flex items-center justify-center">
        AI
      </div>
    </header>
  );
};

export default Header;
