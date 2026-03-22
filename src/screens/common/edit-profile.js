import auth from "@react-native-firebase/auth";
import firestore from "@react-native-firebase/firestore";

import { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity
} from "react-native";

export default function EditProfile() {

const user = auth().currentUser;

const [mobile,setMobile] = useState("");
const [name,setName] = useState("");
const [email,setEmail] = useState("");
const [password,setPassword] = useState("");
const [confirmPassword,setConfirmPassword] = useState("");

const [gst,setGst] = useState("");
const [gstVerified,setGstVerified] = useState(false);

const [pincode,setPincode] = useState("");
const [city,setCity] = useState("");
const [stateLoc,setStateLoc] = useState("");
const [address,setAddress] = useState("");
const [verificationLevel, setVerificationLevel] = useState("");

const [confirmation,setConfirmation] = useState(null);
const [otp,setOtp] = useState("");

const [otpSent,setOtpSent] = useState(false);

const [sending,setSending] = useState(false);
const [verifying,setVerifying] = useState(false);
const [success,setSuccess] = useState(false);
const [verifyingGST,setVerifyingGST] = useState(false);

/* ---------------- LOAD USER ---------------- */

useEffect(()=>{
const load = async()=>{

const snap = await firestore().collection("users").doc(user.uid).get();

if(snap.exists){
const d = snap.data();

setMobile(d.mobile || "");
setName(d.name || "");
setEmail(d.email || "");
setGst(d.gst || "");
setPincode(d.pincode || "");
setCity(d.city || "");
setStateLoc(d.state || "");
setAddress(d.address || "");
setVerificationLevel(d.verificationLevel || "");


setGstVerified(!!d.gstVerified);
}
};

load();
},[]);

/* ---------------- GST VERIFY ---------------- */

const verifyGST = async () => {
  const normalizedGst = gst.trim().toUpperCase();

  if (normalizedGst.length !== 15) {
    Alert.alert("Invalid GST", "Enter 15-digit GST number");
    return;
  }

  if (verifyingGST || success) return;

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
      Alert.alert("GST Error", data.error || "GST number not found");
      setVerifyingGST(false);
      return;
    }

    // ✅ ONLY UPDATE COMMON FIELDS (NO ROLE LOGIC HERE)

    setAddress(data.address || "");
    setCity(data.city || "");
    setPincode(data.pincode || "");
    setStateLoc(data.state || "");
    setVerificationLevel('gst');

    setGstVerified(true);

  } catch (e) {
    console.log("GST VERIFY ERROR:", e);
    Alert.alert("GST verification failed");
  }

  setVerifyingGST(false);
};

/* ---------------- PIN FETCH ---------------- */

const fetchPin = async()=>{

if(!pincode || pincode.length !== 6){
Alert.alert("Invalid PIN");
return;
}

try{
const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
const data = await res.json();

if(data[0]?.Status === "Success"){
const post = data[0].PostOffice[0];
setCity(post.District);
setStateLoc(post.State);
}else{
Alert.alert("PIN not found");
}
}catch{
Alert.alert("PIN fetch failed");
}

};

/* ---------------- SEND OTP ---------------- */

const sendOTP = async()=>{

if(sending || success) return;

try{

setSending(true);

const confirm = await auth().signInWithPhoneNumber("+91"+mobile);

setConfirmation(confirm);
setOtpSent(true);

Alert.alert("OTP Sent");

}catch(e){
Alert.alert("OTP Failed");
}

setSending(false);
};

/* ---------------- VERIFY OTP ---------------- */

const verifyOTP = async()=>{

if(verifying || success) return;

if(password && password !== confirmPassword){
Alert.alert("Passwords do not match");
return;
}

try{

setVerifying(true);

await confirmation.confirm(otp);

const currentUser = auth().currentUser;

/* LINK EMAIL */

if(email && password){
const credential =
auth.EmailAuthProvider.credential(email,password);

await currentUser.linkWithCredential(credential);
}

/* SAVE PROFILE */

await firestore()
.collection("users")
.doc(currentUser.uid)
.update({

mobile,
email,
gst: gstVerified ? gst : null,
gstVerified,
pincode,
city,
state: stateLoc,
address,
verificationLevel,

updatedAt: firestore.FieldValue.serverTimestamp()

});

setSuccess(true);

Alert.alert("Profile Updated");

}catch(e){
Alert.alert("Verification failed");
setVerifying(false);
}

};

/* ---------------- UI ---------------- */

return(

<ScrollView style={styles.container}>

<Text style={styles.title}>Edit Profile</Text>

<Text style={styles.label}>Mobile</Text>
<TextInput style={styles.input} value={mobile} onChangeText={setMobile}/>

<Text style={styles.label}>Name</Text>
<TextInput style={[styles.input,{opacity:0.6}]} value={name} editable={false}/>

<Text style={styles.label}>Email</Text>
<TextInput style={styles.input} value={email} onChangeText={setEmail}/>

<Text style={styles.label}>Password</Text>
<TextInput style={styles.input} secureTextEntry value={password} onChangeText={setPassword}/>

<Text style={styles.label}>Confirm Password</Text>
<TextInput style={styles.input} secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword}/>

<Text style={styles.label}>GST</Text>
<TextInput style={styles.input} value={gst} onChangeText={(t) => setGst(t.toUpperCase())} editable={!gstVerified}/>

<TouchableOpacity
style={[
styles.secondaryButton,
(verifyingGST || success) && {opacity:0.5}
]}
onPress={verifyGST}
disabled={verifyingGST || success}
>
<Text style={styles.secondaryText}>
{verifyingGST ? "Verifying..." : gstVerified ? "GST Verified" : "Verify GST"}
</Text>
</TouchableOpacity>

<Text style={styles.label}>Pincode</Text>
<TextInput
style={styles.input}
value={pincode}
onChangeText={setPincode}
editable={!gstVerified}
/>

{!gstVerified && (
<TouchableOpacity style={styles.secondaryButton} onPress={fetchPin}>
<Text style={styles.secondaryText}>Fetch PIN</Text>
</TouchableOpacity>
)}

<Text style={styles.label}>City</Text>
<TextInput style={[styles.input,{opacity:0.6}]} value={city} editable={false}/>

<Text style={styles.label}>State</Text>
<TextInput style={[styles.input,{opacity:0.6}]} value={stateLoc} editable={false}/>

<Text style={styles.label}>Address</Text>
<TextInput style={[styles.input,{opacity:0.6}]} value={address} editable={false}/>

{!otpSent ? (
<TouchableOpacity
style={[
styles.button,
(sending || success) && {opacity:0.5}
]}
onPress={sendOTP}
disabled={sending || success}
>
<Text style={styles.buttonText}>
{sending ? "Sending..." : "Send OTP"}
</Text>
</TouchableOpacity>
) : (
<>
<TextInput
style={styles.input}
placeholder="Enter OTP"
value={otp}
onChangeText={setOtp}
keyboardType="number-pad"
/>

<TouchableOpacity
style={[
styles.button,
(verifying || success || otp.length < 6) && {opacity:0.5}
]}
onPress={verifyOTP}
disabled={verifying || success || otp.length < 6}
>
<Text style={styles.buttonText}>
{verifying ? "Verifying..." : "Verify & Save"}
</Text>
</TouchableOpacity>
</>
)}

</ScrollView>
);
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
container:{flex:1,backgroundColor:"#0B1F3B",padding:20},
title:{color:"#fff",fontSize:22,marginBottom:20,fontWeight:"700"},
label:{color:"#D4AF37",marginBottom:6},
input:{backgroundColor:"#122A4D",color:"#fff",padding:14,borderRadius:12,marginBottom:12},
button:{backgroundColor:"#D4AF37",padding:16,borderRadius:12,marginTop:10},
buttonText:{textAlign:"center",fontWeight:"700",color:"#0B1F3B"},
secondaryButton:{backgroundColor:"#1E3A63",padding:12,borderRadius:10,marginBottom:12},
secondaryText:{color:"#D4AF37",textAlign:"center"}
});