import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { WebView } from "react-native-webview";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Constants from "expo-constants";

// In Expo Go, hostUri is the Mac's LAN address the phone used to load this
// bundle (e.g. "192.168.5.191:8081"). The Next.js dev server runs on the same
// machine on port 3000, so reuse that host. Can still be changed via ⚙ Server.
// EXPO_PUBLIC_WEB_URL (e.g. a https://….trycloudflare.com tunnel) wins, for
// networks where the phone cannot reach the Mac directly.
const lanHost = Constants.expoConfig?.hostUri?.split(":")[0];
const DEFAULT_URL =
  process.env.EXPO_PUBLIC_WEB_URL ??
  (lanHost ? `http://${lanHost}:3000` : "http://localhost:3000");

export default function App() {
  return (
    <SafeAreaProvider>
      <StockLineShell />
    </SafeAreaProvider>
  );
}

function StockLineShell() {
  const [targetUrl, setTargetUrl] = useState(DEFAULT_URL);
  const [inputUrl, setInputUrl] = useState(DEFAULT_URL);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [showConfig, setShowConfig] = useState(false);

  const handleApplyUrl = () => {
    let formatted = inputUrl.trim();
    if (!formatted.startsWith("http://") && !formatted.startsWith("https://")) {
      formatted = `http://${formatted}`;
    }
    setTargetUrl(formatted);
    setHasError(false);
    setLoading(true);
    setShowConfig(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ExpoStatusBar style="light" />

      {/* Top Header Bar */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>StockLine Mobile</Text>
        <TouchableOpacity
          style={styles.configBtn}
          onPress={() => setShowConfig(!showConfig)}
        >
          <Text style={styles.configBtnText}>
            {showConfig ? "✕ Close" : "⚙ Server"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Server URL Config Bar */}
      {showConfig && (
        <View style={styles.configPanel}>
          <Text style={styles.configLabel}>Web App Server URL:</Text>
          <View style={styles.configInputRow}>
            <TextInput
              style={styles.urlInput}
              value={inputUrl}
              onChangeText={setInputUrl}
              placeholder="http://192.168.1.X:3000"
              placeholderTextColor="#999"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity style={styles.applyBtn} onPress={handleApplyUrl}>
              <Text style={styles.applyBtnText}>Connect</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.hintText}>
            💡 Tip: Replace localhost with your computer's local Wi-Fi IP address (e.g., http://192.168.1.100:3000) when testing via Expo Go on your phone.
          </Text>
        </View>
      )}

      {/* Connection Error Screen */}
      {hasError ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>📡</Text>
          <Text style={styles.errorTitle}>Cannot Connect to StockLine</Text>
          <Text style={styles.errorText}>
            Unable to reach: {targetUrl}
          </Text>
          <Text style={styles.errorSubtext}>
            1. Ensure `npm run dev` is running on your computer.{"\n"}
            2. Make sure your phone and computer are on the same Wi-Fi.{"\n"}
            3. Enter your computer's LAN IP address in the Server settings above.
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => { setHasError(false); setLoading(true); }}>
            <Text style={styles.retryBtnText}>🔄 Retry Connection</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* WebView Container */
        <View style={styles.webviewContainer}>
          <WebView
            source={{ uri: targetUrl }}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setHasError(true);
            }}
            style={styles.webview}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            allowsInlineMediaPlayback={true}
            pullToRefreshEnabled={true}
            startInLoadingState={false}
          />
          {loading && (
            <View style={styles.loaderContainer}>
              <ActivityIndicator size="large" color="#C1633B" />
              <Text style={styles.loadingText}>Loading StockLine...</Text>
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#C1633B",
  },
  header: {
    height: 48,
    backgroundColor: "#C1633B",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  configBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  configBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  configPanel: {
    backgroundColor: "#FAF7F5",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#E8E2DD",
  },
  configLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4A403A",
    marginBottom: 6,
  },
  configInputRow: {
    flexDirection: "row",
    gap: 8,
  },
  urlInput: {
    flex: 1,
    height: 40,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D6CCC4",
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 13,
    color: "#1E1815",
  },
  applyBtn: {
    backgroundColor: "#C1633B",
    paddingHorizontal: 16,
    height: 40,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  applyBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  hintText: {
    fontSize: 11,
    color: "#7A6E66",
    marginTop: 8,
    lineHeight: 16,
  },
  webviewContainer: {
    flex: 1,
    backgroundColor: "#FFF9F6",
  },
  webview: {
    flex: 1,
  },
  loaderContainer: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#FAF7F5",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    color: "#7A6E66",
    fontSize: 13,
    fontWeight: "500",
  },
  errorContainer: {
    flex: 1,
    backgroundColor: "#FAF7F5",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#2C221E",
    marginBottom: 8,
  },
  errorText: {
    fontSize: 13,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    color: "#C1633B",
    backgroundColor: "#F5EBE6",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 16,
  },
  errorSubtext: {
    fontSize: 12,
    color: "#6B5E57",
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 24,
  },
  retryBtn: {
    backgroundColor: "#C1633B",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  retryBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});
