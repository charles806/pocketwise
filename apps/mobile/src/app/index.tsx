import { View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "../context/AuthContext";

const Index = () => {
  const { accessToken, user, isLoading } = useAuth();

  if (isLoading) {
    return <View style={{ flex: 1, backgroundColor: "#fff" }} />;
  }

  if (!accessToken) {
    return <Redirect href="/login" />;
  }

  if (!user?.onboardingComplete) {
    return <Redirect href="/(onboarding)" />;
  }

  return <Redirect href={"/wallet"} />;
};

export default Index;
