import React, { Component, ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Colors from "../constants/colors";

type ErrorBoundaryState = {
  hasError: boolean;
  message?: string;
};

type ErrorBoundaryProps = {
  children: ReactNode;
};

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error) {
    console.log("error-boundary", error.message);
  }

  handleReset = () => {
    console.log("error-boundary-reset");
    this.setState({ hasError: false, message: undefined });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container} testID="error-boundary">
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.message}>{this.state.message ?? "Please try again."}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={this.handleReset}
            testID="error-boundary-reset"
            style={({ pressed }) => [
              styles.resetButton,
              { opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text style={styles.resetText}>Try Again</Text>
          </Pressable>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.light.text,
  },
  message: {
    fontSize: 13,
    color: Colors.light.tabIconDefault,
    textAlign: "center" as const,
  },
  resetButton: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  resetText: {
    color: Colors.light.card,
    fontWeight: "700" as const,
  },
});
