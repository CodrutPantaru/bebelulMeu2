import { serve } from "https://deno.land/std@0.136.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.0";

interface GooglePlayVerifyResponse {
  success: boolean;
  message: string;
  purchaseState?: string;
  orderId?: string;
  endsAt?: string;
}

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    // Get JWT from Authorization header
    const authHeader = req.headers.get("authorization");
    const jwt = authHeader?.replace("Bearer ", "");

    if (!jwt) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    // Verify JWT and get user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(jwt);

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    const { productId, transactionId, packageName } = await req.json();

    if (!productId || !transactionId || !packageName) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Verify with Google Play API
    const accessToken = await getGooglePlayAccessToken();
    const purchaseData = await verifyGooglePlayPurchase(
      packageName,
      productId,
      transactionId,
      accessToken
    );

    // purchaseState: 0 = purchased, 1 = canceled
    if (purchaseData.purchaseState === "0" || purchaseData.purchaseState === 0) {
      // Get product details and calculate end date
      const { interval, durationDays } = getProductDetails(productId);

      const trialEndsAt = new Date();
      trialEndsAt.setDate(trialEndsAt.getDate() + durationDays);

      // Update user with pro access
      const { error: updateError } = await supabase.auth.admin.updateUserById(
        user.id,
        {
          user_metadata: {
            trial_started_at: new Date().toISOString(),
            trial_ends_at: trialEndsAt.toISOString(),
            trial_status: "active",
            google_play_purchase_token: transactionId,
            google_play_product_id: productId,
          },
          app_metadata: {
            plan: "pro",
            plan_status: "trialing",
          },
        }
      );

      if (updateError) throw updateError;

      const response: GooglePlayVerifyResponse = {
        success: true,
        message: "Pro access activated",
        purchaseState: "purchased",
        orderId: purchaseData.orderId,
        endsAt: trialEndsAt.toISOString(),
      };

      return new Response(JSON.stringify(response), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ error: "Purchase invalid or canceled" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

async function getGooglePlayAccessToken(): Promise<string> {
  try {
    const serviceAccountJson = JSON.parse(
      Deno.env.get("GOOGLE_PLAY_SERVICE_ACCOUNT") || "{}"
    );

    if (!serviceAccountJson.private_key) {
      throw new Error(
        "GOOGLE_PLAY_SERVICE_ACCOUNT not configured properly"
      );
    }

    const header = {
      alg: "RS256",
      typ: "JWT",
    };

    const now = Math.floor(Date.now() / 1000);
    const payload = {
      iss: serviceAccountJson.client_email,
      scope:
        "https://www.googleapis.com/auth/androidpublisher",
      aud: "https://www.googleapis.com/oauth2/v4/token",
      exp: now + 3600,
      iat: now,
    };

    const headerEncoded = btoa(JSON.stringify(header));
    const payloadEncoded = btoa(JSON.stringify(payload));
    const signature = await signJWT(
      `${headerEncoded}.${payloadEncoded}`,
      serviceAccountJson.private_key
    );
    const jwt = `${headerEncoded}.${payloadEncoded}.${signature}`;

    const response = await fetch("https://www.googleapis.com/oauth2/v4/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
    });

    if (!response.ok) {
      throw new Error(`Failed to get access token: ${response.statusText}`);
    }

    const data = await response.json();
    return data.access_token;
  } catch (error) {
    console.error("Error getting access token:", error);
    throw error;
  }
}

async function signJWT(message: string, privateKey: string): Promise<string> {
  // Import crypto
  const encoder = new TextEncoder();
  const data = encoder.encode(message);

  // Parse PEM key
  const pemHeader = "-----BEGIN RSA PRIVATE KEY-----";
  const pemFooter = "-----END RSA PRIVATE KEY-----";
  const pemContents = privateKey
    .substring(pemHeader.length, privateKey.length - pemFooter.length)
    .replace(/\s/g, "");

  const binaryString = atob(pemContents);
  const binaryArray = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    binaryArray[i] = binaryString.charCodeAt(i);
  }

  // Use Web Crypto API to sign
  const key = await crypto.subtle.importKey(
    "pkcs8",
    binaryArray,
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256",
    },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    data
  );

  // Convert to base64url
  const signatureArray = Array.from(new Uint8Array(signature));
  const signatureBase64 = btoa(String.fromCharCode(...signatureArray))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");

  return signatureBase64;
}

async function verifyGooglePlayPurchase(
  packageName: string,
  productId: string,
  transactionId: string,
  accessToken: string
): Promise<any> {
  try {
    const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/purchases/subscriptions/${productId}/tokens/${transactionId}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error("Purchase token not found");
      }
      throw new Error(
        `Google Play API error: ${response.status} ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error verifying purchase:", error);
    throw error;
  }
}

function getProductDetails(productId: string): {
  interval: string;
  durationDays: number;
} {
  const mapping: Record<
    string,
    { interval: string; durationDays: number }
  > = {
    bebelulmeu_pro_monthly: { interval: "monthly", durationDays: 30 },
    bebelulmeu_pro_quarterly: { interval: "quarterly", durationDays: 90 },
    bebelulmeu_pro_biannual: { interval: "biannual", durationDays: 180 },
    bebelulmeu_pro_annual: { interval: "annual", durationDays: 365 },
  };

  return (
    mapping[productId] || { interval: "unknown", durationDays: 7 }
  );
}
