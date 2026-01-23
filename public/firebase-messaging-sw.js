importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

// Initialize the Firebase app in the service worker by passing in the messagingSenderId.
firebase.initializeApp({
  apiKey: "AIzaSyC4h1V9IWIn1a6THf9W17TG658DI4Y0uNQ",
  authDomain: "peso-ai-help.vercel.app",
  projectId: "peso-ai-v2",
  storageBucket: "peso-ai-v2.firebasestorage.app",
  messagingSenderId: "515579775356",
  appId: "1:515579775356:web:ebe27afb8476f2bf853cf9",
  measurementId: "G-FVFE1T5L2K"
});

// Retrieve an instance of Firebase Messaging so that it can handle background
// messages.
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  // Customize notification here (optional, handled automatically by browser mostly)
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.png', // We will assume logo.png exists in public or use a default one
    badge: '/logo.png',
    vibrate: [200, 100, 200]
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
