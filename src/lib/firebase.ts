'use client';
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  "projectId": "studio-3263025872-25430",
  "appId": "1:721069599354:web:6a2e08aaade0509b11a9c3",
  "apiKey": "AIzaSyBHuwquf3JcdpgGSxdYu6lyspTRtcknIII",
  "authDomain": "studio-3263025872-25430.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "721069599354",
  storageBucket: "studio-3263025872-25430.appspot.com"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);