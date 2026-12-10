"use client";

import HamburgerNav from "./hamburger-nav";

export default function Header() {
  const pathname = window.location.pathname;
  const navLinkClass = "inline-block transition-transform duration-0 hover:scale-[1.03]";
  const maybeApplyActiveStyle = (linkPath: string) =>
    (pathname.includes(linkPath) && linkPath !== "/") ||
    (pathname === linkPath) ? 'font-semibold' : '';

  const isAboutPage = pathname.includes("/about");
  const isAboutGospelPage = pathname.includes("/about/gospel");
  const isAboutMinistryPage = pathname.includes("/about/ministry");
  const isAboutSeriesPage = pathname.includes("/about/series");
  const isAboutAuthorPage = pathname.includes("/about/author");

  return (
    <div className="flex align-middle">
      <div className="w-36 h-36 relative flex-none lg:mt-3 mt-1">
        <img src="/alpha2omega-logo.png" className="absolute inset-0 h-full w-full rounded-full border-2 border-black ml-1 lg:ml-0" alt="Alpha2Omega logo" />
      </div>
      <HamburgerNav />
      <div className="flex-1 lg:block hidden">
        <div className="w-[30rem] mt-5 ml-2 text-lg grid grid-cols-[1fr,2px,2fr,2px,2fr,2px,2fr] text-center">
          <div className="col-start-1">
            <a href="/" className={`${navLinkClass} ${maybeApplyActiveStyle('/')}`}>HOME</a>
          </div>
          <div className="col-start-2">|</div>
          <details id="about-nav-details" className="col-start-3 flex flex-col">
            <summary><span className={`${navLinkClass} ${maybeApplyActiveStyle('/about')} cursor-pointer`}>ABOUT</span></summary>
            <div className="text-left text-sm"><a href="/about/gospel" className={navLinkClass}>The Gospel</a></div>
            <div className="text-left text-sm"><a href="/about/ministry" className={navLinkClass}>Ministry</a></div>
            <div className="text-left text-sm"><a href="/about/series" className={navLinkClass}>Series</a></div>
            <div className="text-left text-sm"><a href="/about/author" className={navLinkClass}>Author</a></div>
          </details>
          <div className="col-start-4">|</div>
          <div className="col-start-5">
            <a href="/catalogue" className={`${navLinkClass} ${maybeApplyActiveStyle('/catalogue')}`}>CATALOGUE</a>
          </div>
          <div className="col-start-6">|</div>
          <div className="col-start-7">
            <a href="/contact" className={`${navLinkClass} ${maybeApplyActiveStyle('/contact')}`}>CONTACT</a>
          </div>
        </div>
      </div>
      {!isAboutPage &&       <div className="w-36 h-36 relative flex-none mt-3 lg:block hidden">
      <img src="/alpha6-logo.png" className="absolute inset-0 h-full w-full rounded-full border-2 border-black" alt="Alpha6 logo" />
      </div>}
      {isAboutAuthorPage && 
      <div className="lg:block hidden">
        <img src="/peter-at-pinatubo.jpg" className="mt-2" width={300} height={180} alt="Peter Dennis at Pinotubo, 2024" />
        <span className="absolute text-[0.6rem] font-bold text-white ml-32 -mt-7">Peter Dennis</span>
        <span className="absolute text-[0.6rem] text-white ml-32 -mt-4">Pinatubo, 2024</span>
      </div>}
      {(isAboutGospelPage || isAboutSeriesPage) && 
      <div className="lg:block hidden">
        <img src="/sunset-cropped.jpg" className="mt-2" width={290} height={170} alt="Sunset, Doughboy Bay, Stewart Island" />
      </div>}
      {isAboutMinistryPage && 
      <div className="lg:block hidden">
        <img src="/creation-experience-genesis.jpg" className="mt-2" width={290} height={170} alt="Creation Experience Genesis" />
      </div>}
    </div>
  );
}