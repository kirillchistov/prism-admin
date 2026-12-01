import type { ReactNode } from "react";

interface PhoneFrameProps {
  children: ReactNode;
}

const PhoneFrame = ({ children }: PhoneFrameProps) => {
  return (
    <div className="phone-container">
        <div className="phone-notch" />
        <div className="screen">{children}</div>
      </div>
    );
    // <div className="mx-auto mt-6 flex h-[700px] w-[380px] flex-col rounded-[32px] border border-slate-200 bg-slate-50 shadow-lg">
    //   <div className="mx-auto mt-2 h-6 w-32 rounded-full bg-slate-200" />
    //   <div className="mt-2 flex-1 overflow-hidden rounded-[24px] bg-white">
    //     {children}
    //   </div>
    // </div>
  // );
};

export default PhoneFrame;
