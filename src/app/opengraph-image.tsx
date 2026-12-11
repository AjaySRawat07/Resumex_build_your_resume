import { ImageResponse } from "next/og";

export const alt =
  "Resumix — AI Resume Builder & ATS Optimizer with 20 A4 Templates and Vector PDF Export";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F6F4EF",
          color: "#121417",
          padding: "56px 64px",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#121417",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 800,
              }}
            >
              R
            </div>
            <span
              style={{
                fontSize: "30px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              Resumix
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 16px",
              borderRadius: "999px",
              border: "1px solid #D9D3C7",
              backgroundColor: "#FFFFFF",
              fontSize: "18px",
              fontWeight: 600,
              color: "#047857",
            }}
          >
            ATS-Ready · Free Guest Sandbox
          </div>
        </div>

        {/* Center editorial headline + specimen strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "44px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              maxWidth: "700px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: "56px",
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
              }}
            >
              <span>Build a resume that reads</span>
              <span style={{ color: "#1E40AF" }}>
                sharp to humans &amp; parsers.
              </span>
            </div>
            <div
              style={{
                fontSize: "24px",
                lineHeight: 1.4,
                color: "#4E5561",
              }}
            >
              20 A4 templates, hybrid deterministic + Gemini Flash ATS scoring,
              ATS X-Ray PDF inspection, and selectable vector PDFs.
            </div>
          </div>

          {/* Minimal A4 Specimen Card */}
          <div
            style={{
              width: "300px",
              height: "360px",
              borderRadius: "14px",
              border: "1px solid #DFD9CE",
              backgroundColor: "#FFFFFF",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxShadow: "0 18px 40px rgba(18, 20, 23, 0.12)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <div
                style={{
                  width: "160px",
                  height: "16px",
                  borderRadius: "4px",
                  backgroundColor: "#121417",
                }}
              />
              <div
                style={{
                  width: "110px",
                  height: "10px",
                  borderRadius: "4px",
                  backgroundColor: "#1E40AF",
                }}
              />
              <div
                style={{
                  marginTop: "10px",
                  height: "1px",
                  width: "100%",
                  backgroundColor: "#E4E0D8",
                }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div
                style={{
                  width: "100%",
                  height: "9px",
                  borderRadius: "3px",
                  backgroundColor: "#E4E0D8",
                }}
              />
              <div
                style={{
                  width: "92%",
                  height: "9px",
                  borderRadius: "3px",
                  backgroundColor: "#E4E0D8",
                }}
              />
              <div
                style={{
                  width: "85%",
                  height: "9px",
                  borderRadius: "3px",
                  backgroundColor: "#E4E0D8",
                }}
              />
              <div
                style={{
                  marginTop: "8px",
                  width: "100%",
                  height: "9px",
                  borderRadius: "3px",
                  backgroundColor: "#EDE9E0",
                }}
              />
              <div
                style={{
                  width: "78%",
                  height: "9px",
                  borderRadius: "3px",
                  backgroundColor: "#EDE9E0",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                borderRadius: "8px",
                backgroundColor: "#ECFDF5",
                border: "1px solid #A7F3D0",
                fontSize: "16px",
                fontWeight: 700,
                color: "#047857",
              }}
            >
              <span>ATS X-Ray</span>
              <span>Vector PDF</span>
            </div>
          </div>
        </div>

        {/* Bottom capability ledger */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #E4E0D8",
            paddingTop: "20px",
            fontSize: "19px",
            color: "#4E5561",
            fontWeight: 600,
          }}
        >
          <span>20 A4 Layouts · 8 Engines</span>
          <span>Hybrid ATS + Copilot</span>
          <span>Fit to One Page</span>
          <span style={{ color: "#121417" }}>resumix.app</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
