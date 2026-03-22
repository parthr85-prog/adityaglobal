import { createNativeStackNavigator } from "@react-navigation/native-stack";

import ForgotPassword from "../screens/auth/forgot-password";
import Login from "../screens/auth/login";
import RegisterScreen from "../screens/auth/RegisterScreen";


const Stack = createNativeStackNavigator();

export default function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={Login} />
      <Stack.Screen name="Register" component={RegisterScreen} />
       <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
      
    </Stack.Navigator>
  );
}