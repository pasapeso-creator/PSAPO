import { getToken, onMessage } from "firebase/messaging";
import { messaging, db, auth } from "../firebase";
import { doc, updateDoc, arrayUnion, setDoc, getDoc } from "firebase/firestore";

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;

export const requestNotificationPermission = async () => {
  if (!messaging) return;

  try {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      const token = await getToken(messaging, {
        vapidKey: VAPID_KEY,
      });
      console.log("[FCM] Token:", token);
      
      if (token) {
        await saveTokenToDatabase(token);
      }
    } else {
      console.log("[FCM] Permission denied");
    }
  } catch (error) {
    console.error("[FCM] Error requesting permission:", error);
  }
};

const saveTokenToDatabase = async (token: string) => {
  const user = auth.currentUser;
  if (!user) {
    console.log("[FCM] waiting for user to sign in to save token...");
    // Token will be saved after login if we handle it there, or we can save to local storage
    localStorage.setItem("fcmToken", token);
    return;
  }

  const userRef = doc(db, "users", user.uid);
  try {
    // Check if document exists first
    const docSnap = await getDoc(userRef);
    if (docSnap.exists()) {
       await updateDoc(userRef, {
        fcmTokens: arrayUnion(token),
        lastFcmUpdate: new Date()
      });
    } else {
       // Should rarely happen for logged in users, but safe fallback
       await setDoc(userRef, {
        fcmTokens: [token],
        lastFcmUpdate: new Date()
       }, { merge: true });
    }
    console.log("[FCM] Token saved to user profile");
    localStorage.removeItem("fcmToken"); // Clear temp storage
  } catch (error) {
    console.error("[FCM] Error saving token:", error);
  }
};

// Handle foreground messages
export const onMessageListener = () =>
  new Promise((resolve) => {
    if (!messaging) return;
    onMessage(messaging, (payload) => {
      console.log("[FCM] Foreground message received:", payload);
      resolve(payload);
    });
  });
