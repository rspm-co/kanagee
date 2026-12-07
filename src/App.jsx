import React from 'react';
import HousefullPage from './components/HousefullPage';
import {event} from './config/event';
import SiteShell from './components/SiteShell';
import {SiteHeader,SiteFooter} from './components/SiteChrome';
import HomePage from './components/FestivalPage';
import AboutPage from './components/AboutPage';
import LandingPage from './components/LandingPage';
import Admin from './components/Admin';
import InformationPage from './components/InformationPage';
import FeedbackPage from './components/FeedbackPage';
import PostEventPage from './components/PostEventPage';
import {informationPages} from './config/site.js';
export default function App({routePath}={}){
 const path=(routePath??window.location.pathname).replace(/\/$/,'');
 if(path==='/feedback')return <FeedbackPage/>;
 if(event.feedbackEnabled&&(path===''||(event.housefull&&!['/admin','/about','/contact','/terms','/privacy'].includes(path))))return <PostEventPage/>;
 if(event.housefull&&path!=='/admin'&&path!=='/about'&&!informationPages[path])return <HousefullPage/>;
 return <SiteShell path={path}>{paused=>path==='/admin'?<Admin/>:informationPages[path]?<InformationPage path={path} header={<SiteHeader/>} footer={<SiteFooter/>}/>:path==='/about'?<AboutPage/>:path==='/festival'?<HomePage paused={paused}/>:<LandingPage paused={paused} footer={<SiteFooter/>}/>}</SiteShell>;
}
