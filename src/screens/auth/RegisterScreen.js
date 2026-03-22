import auth from "@react-native-firebase/auth";
import firestore from "@react-native-firebase/firestore";

import { useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";

import { useNavigation } from "@react-navigation/native";
import { saveUserProfile } from "../../../saveUserProfile";
import { checkMobileIndex } from "../../../utils/checkMobileIndex";

import { Linking } from "react-native";


export default function RegisterScreen() {

  const openLink = async (url) => {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Error", "Unable to open link");
  }
};

  const navigation = useNavigation();

  const [role, setRole] = useState(null);

  // OTP
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [otpSent, setOtpSent] = useState(false);

  // Common
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Company
  const [companyName, setCompanyName] = useState("");
  const [authorizedPerson, setAuthorizedPerson] = useState("");

  // Contractor / Labour
  const [name, setName] = useState("");

  // GST
  const [gst, setGst] = useState("");
  const [gstVerified, setGstVerified] = useState(false);
  const [hasGST, setHasGST] = useState(false);
  const [skipGST, setSkipGST] = useState(false);

  // Address
  const [pincode, setPincode] = useState("");
  const [city, setCity] = useState("");
  const [stateLoc, setStateLoc] = useState("");
  const [address, setAddress] = useState("");

  // Terms
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [acceptDisclaimer, setAcceptDisclaimer] = useState(false);
  const [acceptRefund, setAcceptRefund] = useState(false);

  const [loading, setLoading] = useState(false);

  const isValidEmail = (email) => /\S+@\S+\.\S+/.test(email);

  const [verifyingGST, setVerifyingGST] = useState(false);

  // 🔥 ADD THIS STATE
const [otpLoading, setOtpLoading] = useState(false);
const [verifyLoading, setVerifyLoading] = useState(false);
const [success, setSuccess] = useState(false);
const [otpTimer, setOtpTimer] = useState(600); // 10 mins = 600 sec

const [otpLocked, setOtpLocked] = useState(false);

useEffect(() => {
  if (!otpSent || otpTimer <= 0) return;

  const interval = setInterval(() => {
    setOtpTimer((prev) => prev - 1);
  }, 1000);

  return () => clearInterval(interval);
}, [otpSent, otpTimer]); 

    setOtpSent(true);
    setOtpLocked(true);
    setOtpTimer(600);

 

  /* ---------------- GST VERIFY ---------------- */

  const verifyGST = async () => {
    const normalizedGst = gst.trim().toUpperCase();
    if (normalizedGst.length !== 15) {
      Alert.alert("Invalid GST", "Enter 15-digit GST number");
      return;
    }

    try {
      setVerifyingGST(true);

      const res = await fetch(
        "https://asia-south1-buildo-940cd.cloudfunctions.net/verifyGST",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ gstNo: normalizedGst }),
        }
      );

      const data = await res.json();

      if (!data.valid) {
  Alert.alert(
    "GST Error",
    data.error || "GST number not found"
    
  );
  return;
}

if (role === "contractor" || role === "labour") {
  setName(data.tradeName || "");
}

      setCompanyName(data.tradeName); 
      setAuthorizedPerson(data.legalName);
      setAddress(data.address);
      setCity(data.city);
      setPincode(data.pincode);
      setStateLoc(data.state);

      setGstVerified(true);
    } catch (e) {
      console.log("GST VERIFY ERROR:", e);
      Alert.alert("GST verification failed");
    } finally {
      setVerifyingGST(false);
    }
  };

  /* ---------------- PINCODE ---------------- */

  const fetchPincodeDetails = async (pin) => {
  if (!pin || pin.length !== 6) {
    Alert.alert("Invalid PIN", "Enter 6 digit PIN code");
    return;
  }

  try {
    const res = await fetch(
      `https://api.postalpincode.in/pincode/${pin}`
    );

    const data = await res.json();

    if (data[0]?.Status === "Success") {
      const post = data[0].PostOffice[0];

      setCity(post.District);
      setStateLoc(post.State);

    } else {
      Alert.alert("PIN not found");
    }

  } catch (e) {
    Alert.alert("Error fetching PIN details");
  }
};

  const handlePincodeChange = (value) => {
  setPincode(value);
};

  /* ---------------- REGISTER → SEND OTP ---------------- */

  const handleRegister = async () => {
  if (otpLoading || success) return;
  try {
    setOtpLoading(true);

    /*await auth().signOut(); */// 🔥 ADD THIS LINE

    const existing = await checkMobileIndex(mobile);
    if (existing) {
      Alert.alert("Mobile already registered");
      setOtpLoading(false);
      return;
    }

    const confirm = await auth().signInWithPhoneNumber("+91" + mobile);

    setConfirmation(confirm);


    Alert.alert("OTP Sent");

  } catch (e) {
    console.log("OTP ERROR:", e);
    Alert.alert("Failed to send OTP", e.message);
  }

  setOtpLoading(false);
};

  /* ---------------- VERIFY OTP & COMPLETE ---------------- */

  const verifyOTP = async () => {
    if (verifyLoading || success ) return;

    if (otpTimer <= 0) {
  Alert.alert("OTP Expired", "Please request a new OTP");
  return;
}

  try {
    setVerifyLoading(true);
    // 1. Verify OTP → logs in phone user
    await confirmation.confirm(otp);

    // 2. Get CURRENT USER (phone user)
    const user = auth().currentUser;

    // 3. Link email/password to SAME user
    const credential = auth.EmailAuthProvider.credential(email, password);
    await user.linkWithCredential(credential);

    // 4. Use SAME UID (VERY IMPORTANT)
    const uid = user.uid;

    // 5. Save profile
    await saveUserProfile({
      uid,
      role,
      mobile,
      email,
      companyName,
      authorizedPerson,
      name: role === "company"
  ? authorizedPerson
  : (name || companyName),
      gst: (!skipGST && gstVerified)
  ? gst.trim().toUpperCase()
  : null,
      verificationLevel:
  role === "company"
    ? "gst"
    : (!skipGST && gstVerified)
    ? "gst"
    : "basic",

gstVerified: role === "company"
  ? true
  : (!skipGST && gstVerified),
      pincode,
      city,
      state: stateLoc,
      address,
      termsAccepted: true,
privacyAccepted: true,
disclaimerAccepted: true,
refundAccepted: true,
acceptedAt: firestore.FieldValue.serverTimestamp()
    });

    // 6. Indexes
    await firestore().collection("mobileIndex").doc(mobile).set({
      uid,
      role,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
const normalizedGst = gst.trim().toUpperCase();
    if (!skipGST && gstVerified) {
      await firestore().collection("gstIndex").doc(normalizedGst).set({
        uid,
        role,
        createdAt: firestore.FieldValue.serverTimestamp(),
      });
    }

    setSuccess(true);

    Alert.alert("Registration Successful");

  } catch (e) {
    console.log("VERIFY ERROR:", e);
    Alert.alert("Invalid OTP or Email already used");
    setVerifyLoading(false);
    setOtpLocked(false);
  }
};

const isFormValid = () => {

  if (!role) return false;

  // Common required
  if (!mobile || mobile.length !== 10) return false;
  if (!email || !isValidEmail(email)) return false;
  if (!password || password.length < 6) return false;
  // 🔴 ADDRESS VALIDATION BASED ON GST

const isUsingGST =
  role === "company" || (!skipGST && gstVerified);

// 🔴 ADDRESS VALIDATION

if (isManualAddress) {
  if (!pincode || pincode.length !== 6) return false;
  if (!city || !stateLoc || !address) return false;
}

  // Role specific
  if (role === "company") {
    if (!gst || !gstVerified) return false;
    if (!companyName || !authorizedPerson) return false;
  }

if ((role === "contractor" || role === "labour")) {
  if (!skipGST && !gstVerified) return false;
  if (!name) return false;
}

  // Terms
  if (
    !acceptTerms ||
    !acceptPrivacy ||
    !acceptDisclaimer ||
    !acceptRefund
  ) return false;

  return true;
};

  /* ---------------- UI ---------------- */
const isCompany = role === "company";
const isContractorOrLabour =
  role === "contractor" || role === "labour";
const isManualAddress = isContractorOrLabour && skipGST;
  return (
    <ScrollView 
    style={{ flex: 1, backgroundColor: "#0B1F3B" }}
    contentContainerStyle={styles.container}>

      <Image source={require("../../../assets/images/logo.png")} style={styles.logo}/>
      <Text style={styles.brand}>TORVANTA</Text>

      {!role && (
        <View style={styles.card}>
          <Text style={styles.title}>Choose Role</Text>

          {["company", "contractor", "labour"].map((r) => (
            <TouchableOpacity key={r} style={styles.primaryButton}
             onPress={() => setRole(r)}
             disabled={loading}>
              <Text style={styles.primaryButtonText}>{r.toUpperCase()}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {role && (
  <View style={styles.card}>
    {/* 🔴 GST SECTION */}
{(role === "company" || role === "contractor" || role === "labour") && (
  <>
    {/* GST INPUT */}
    <TextInput
      style={[
        styles.input,
        skipGST && role !== "company" && { opacity: 0.5 }
      ]}
      placeholder={skipGST ? "GST not provided" : "GST Number"}
      value={gst}
      onChangeText={(t) => setGst(t.toUpperCase())}
      editable={role === "company" || !skipGST}
    />

    {/* VERIFY BUTTON */}
    <TouchableOpacity
      style={[
        styles.secondaryButton,
        ((skipGST && role !== "company") || verifyingGST || success) && { opacity: 0.5 }
      ]}
      onPress={verifyGST}
      disabled={ (role !== "company" && skipGST) || verifyingGST || success }
    >
      <Text style={styles.secondaryButtonText}>
        {verifyingGST
          ? "Verifying..."
          : gstVerified
          ? "GST Verified ✅"
          : "Verify GST"}
      </Text>
    </TouchableOpacity>

    {/* 🔁 TOGGLE BUTTON */}
    {(role === "contractor" || role === "labour") && (
      <TouchableOpacity
        onPress={() => {
          if (skipGST) {
            // 👉 Enable GST again
            setSkipGST(false);
          } else {
            // 👉 Disable GST
            setSkipGST(true);
            setGst("");
            setGstVerified(false);
           setPincode("");
           setCity("");
           setStateLoc("");
           setAddress("");
          }
        }}
  style={{
    backgroundColor: "#1E3A63",
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 12,
  }}
  disabled={loading || success}
>
  <Text style={{
    color: "#D4AF37",
    textAlign: "center",
    fontWeight: "700"
  }}>
    {skipGST ? "I HAVE GST" : "I DON’T HAVE GST"}
  </Text>
</TouchableOpacity>
    )}
  </>
)}

    {/* 🔴 COMPANY EXTRA FIELDS */}
    {role === "company" && (
      <>
        <TextInput
          style={styles.input}
          placeholder="Company Name"
          value={companyName}
        />

        <TextInput
          style={styles.input}
          placeholder="Authorized Person"
          value={authorizedPerson}
        />
      </>
    )}

    {/* 🔴 CONTRACTOR / LABOUR NAME */}
    {(role === "contractor" || role === "labour") && (
      <TextInput
        style={styles.input}
        placeholder="Full Name"
        value={name}
        onChangeText={setName}
      />
    )}
          <TextInput style={styles.input} placeholder="Mobile" value={mobile} onChangeText={setMobile}/>
          <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={setEmail}/>
          <TextInput style={styles.input} placeholder="Password" secureTextEntry value={password} onChangeText={setPassword}/>

          {/* 🔴 PINCODE FIELD */}

{/* 🔴 PINCODE FIELD */}




<View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>

  <TextInput
    style={[
      styles.input,
      {
        flex: 1,
        marginBottom: 0
      }
    ]}
    placeholder="Pincode"
    value={pincode}
    onChangeText={(value) => {
      setPincode(value);

      // 🔥 Auto fetch ONLY for manual mode
      if (
        (role === "contractor" || role === "labour") &&
        skipGST &&
        value.length === 6
      ) {
        fetchPincodeDetails(value);
      }
    }}
    keyboardType="number-pad"

    // 🔥 Editable ONLY when manual mode
    editable={
      (role === "contractor" || role === "labour") && skipGST
    }
  />

  {/* 🔥 FETCH BUTTON ONLY WHEN NO GST */}
  {(role === "contractor" || role === "labour") && skipGST && (
    <TouchableOpacity
      onPress={() => fetchPincodeDetails(pincode)}
      style={{
        marginLeft: 10,
        backgroundColor: "#1E3A63",
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 10
      }}
    >
      <Text style={{ color: "#D4AF37", fontWeight: "600" }}>
        Fetch
      </Text>
    </TouchableOpacity>
  )}

</View>

{/* 🔴 ADDRESS FIELDS */}



  <>
    <TextInput
      style={styles.input}
      placeholder="City"
      value={city}
      editable={false}
    />

    <TextInput
      style={styles.input}
      placeholder="State"
      value={stateLoc}
      editable={false}
    />

    <TextInput
      style={[styles.input,{height:80}]}
      placeholder="Address"
      value={address}
      onChangeText={setAddress}
      editable={( role === "contractor" || role === "labour") && skipGST} // 🔥 editable only if manual
      multiline
    />
  </>



          {/* TERMS */}
         <View style={{ marginTop: 14 }}>

  {[
    {
      label: "Terms & Conditions",
      state: acceptTerms,
      set: setAcceptTerms,
      link: "https://torvanta.in/terms-conditions.html"
    },
    {
      label: "Privacy Policy",
      state: acceptPrivacy,
      set: setAcceptPrivacy,
      link: "https://torvanta.in/privacy-policy.html"
    },
    {
      label: "Disclaimer",
      state: acceptDisclaimer,
      set: setAcceptDisclaimer,
      link: "https://torvanta.in/disclaimer.html"
    },
    {
      label: "Refund Policy",
      state: acceptRefund,
      set: setAcceptRefund,
      link: "https://torvanta.in/refund-policy.html"
    }
  ].map((item, i) => (

    <TouchableOpacity
      key={i}
      onPress={() => item.set(!item.state)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 10
      }}
    >

      {/* 🔲 BIG CHECKBOX */}
      <View style={{
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: "#D4AF37",
        backgroundColor: item.state ? "#D4AF37" : "transparent",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 10
      }}>
        {item.state && (
          <Text style={{ color: "#0B1F3B", fontWeight: "700" }}>✓</Text>
        )}
      </View>

      {/* 📄 TEXT */}
      <Text style={{ color: "#E5E7EB", fontSize: 15, flex: 1, flexWrap: "wrap" }}>
        I accept{" "}
        <Text
          style={{ color: "#D4AF37", fontWeight: "600" }}
          onPress={() => openLink(item.link)}
        >
          {item.label}
        </Text>
      </Text>

    </TouchableOpacity>

  ))}

</View>

          {!otpSent ? (
<TouchableOpacity
  style={[
    styles.primaryButton,
    (!isFormValid() || otpLoading || success) && { opacity: 0.5 }
  ]}
  onPress={handleRegister}
  disabled={!isFormValid() || otpLoading || success }
>
  <Text style={styles.primaryButtonText}>
    {otpLoading ? "Please wait..." : "SEND OTP"}
  </Text>
</TouchableOpacity>
          ) : (
            <>
              <TextInput style={styles.input} placeholder="Enter OTP" value={otp} onChangeText={setOtp} disabled={!otpLocked}/>
              <Text style={{ color: "#C7D2E2", textAlign: "center", marginBottom: 10 }}>
  OTP valid for {Math.floor(otpTimer / 60)}:
  {String(otpTimer % 60).padStart(2, "0")} minutes
</Text>
              <TouchableOpacity style={[styles.primaryButton,  (!otp || verifyLoading || success ) && { opacity : 0.5 }]} 
              onPress={verifyOTP}
              disabled={ !otp || verifyLoading || success }>
                <Text style={styles.primaryButtonText}>{verifyLoading ? "Verifying..." : "VERIFY & REGISTER"}</Text>
              </TouchableOpacity>
            </>
          )}
       </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:{padding:24,backgroundColor:"#0B1F3B"},
  logo:{width:80,height:80,alignSelf:"center"},
  brand:{color:"#fff",textAlign:"center",fontSize:22,marginBottom:20},
  card:{backgroundColor:"#122A4D",padding:20,borderRadius:18},
  title:{color:"#D4AF37",fontSize:18,marginBottom:12},
  input:{backgroundColor:"#0E2445",padding:14,color:"#fff",marginBottom:12,borderRadius:12},
  primaryButton:{backgroundColor:"#D4AF37",padding:14,borderRadius:12,marginTop:10},
  primaryButtonText:{textAlign:"center",fontWeight:"700",color:"#0B1F3B"},
  secondaryButton:{backgroundColor:"#1E3A63",padding:12,borderRadius:10,marginBottom:10},
  secondaryButtonText:{color:"#D4AF37",textAlign:"center"},
  check:{color:"#C7D2E2", marginBottom:6}
});