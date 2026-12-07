
const crypto = require("crypto");
const { sendRegistrationOtpEmail } = require("../utils/emailService");

const generateOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

const hashOtp = (mobile, otp) => {
  const secret = process.env.OTP_SECRET;

  if (!secret) {
    throw new Error("OTP_SECRET is missing");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(`${mobile}:${otp}`)
    .digest("hex");
};

const sendOtp = async ({ email, name, otp }) => {
  if (!email) {
    throw new Error("Registration email is missing");
  }

  await sendRegistrationOtpEmail({ email, name, otp });

  return { success: true };
};

module.exports = { generateOtp, hashOtp, sendOtp };
