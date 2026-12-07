import React from 'react';
import {renderToString} from 'react-dom/server';
import gsap from 'gsap';
import App from './App.jsx';
import {event} from './config/event.js';

// Hero preloads are controlled by the page template; avoid duplicate React hints.
export function renderPage(path,{housefull=false}={}){event.housefull=housefull;event.ticketBookingEnabled=!housefull&&!event.feedbackEnabled;return renderToString(<App routePath={path}/>).replace(/<link rel="preload" as="image"[^>]*\/>/g,'')}
export function stopBuildMotion(){gsap.ticker.sleep()}
