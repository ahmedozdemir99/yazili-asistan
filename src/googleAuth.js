import { GoogleAuthProvider, getRedirectResult, signInWithPopup, signInWithRedirect, signOut } from "firebase/auth";
import { firebaseAuth } from "./firebase.js";

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

export async function completeGoogleRedirect() {
  return getRedirectResult(firebaseAuth);
}
export async function signInWithGoogle() {
  try {
    return await signInWithPopup(firebaseAuth, provider);
  } catch (error) {
    if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"].includes(error?.code)) {
      await signInWithRedirect(firebaseAuth, provider);
      return null;
    }
    throw error;
  }
}
export async function signOutGoogle() {
  return signOut(firebaseAuth);
}
