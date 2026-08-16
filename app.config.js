module.exports = {
  expo: {
    name: "bonbab-app",
    slug: "bonbab-app",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    newArchEnabled: true,
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff",
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.bonbab.app",
      infoPlist: {
        NSCameraUsageDescription: "BONBAB needs camera access to scan the in-store QR code and collect stamps.",
      },
    },
    android: {
      package: "com.bonbab.app",
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON || "./google-services.json",
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff",
      },
      edgeToEdgeEnabled: true,
      permissions: [
        "CAMERA",
        "android.permission.CAMERA",
        "android.permission.RECORD_AUDIO",
      ],
    },
    web: {
      favicon: "./assets/favicon.png",
    },
    plugins: [
      [
        "expo-camera",
        {
          cameraPermission: "BONBAB needs camera access to scan the in-store QR code and collect stamps.",
        },
      ],
      [
        "expo-notifications",
        {
          color: "#CC2222",
        },
      ],
    ],
    extra: {
      eas: {
        projectId: "d45eab1a-0662-45da-b725-053135ea0b0c",
      },
    },
    owner: "bonbab",
  },
};
