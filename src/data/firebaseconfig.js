// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBR1MWxr_FbLVhRM2z3Rp5i7LC8d0SXFZU",
  authDomain: "revitalize-6f295.firebaseapp.com",
  projectId: "revitalize-6f295",
  storageBucket: "revitalize-6f295.firebasestorage.app",
  messagingSenderId: "684662476382",
  appId: "1:684662476382:web:bf9bad162678ee3c42eecf",
  measurementId: "G-91CGSHPM43",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

function createAuth() {
  const auth = getAuth(app);
  return auth;
}

export const auth = createAuth();
