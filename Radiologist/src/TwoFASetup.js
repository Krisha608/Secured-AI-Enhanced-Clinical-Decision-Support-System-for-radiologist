import { useEffect, useState } from "react";

const TwoFASetup = () => {
  const [qr, setQr] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch("http://localhost:6060/api/2fa/setup", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(data => setQr(data.qr));
  }, []);

  return (
    <div style={{ padding: "20px" }}>
      <h3>Set Up 2FA</h3>
      <p>Scan this QR in Google Authenticator:</p>
      {qr && <img src={qr} alt="QR Code" style={{ width: "200px" }} />}
    </div>
  );
};

export default TwoFASetup;