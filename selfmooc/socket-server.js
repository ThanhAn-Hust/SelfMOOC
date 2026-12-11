/**
 * Standalone Socket.IO server for real-time parent-teacher messaging.
 * Deployment boundary: Deploy on a dedicated persistent Node.js host
 * (e.g., Railway, Fly.io, or Render) over TLS (wss://) and configure
 * NEXT_PUBLIC_SOCKET_URL + CORS_ORIGIN accordingly, because Vercel Serverless
 * functions do not support persistent WebSocket connections.
 */
const { Server } = require("socket.io");
const { jwtVerify } = require("jose");

const port = process.env.PORT || 3001;
const corsOrigin = process.env.CORS_ORIGIN || "http://localhost:3000";

function getSecretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET environment variable must be set (min 16 chars)");
  }
  return new TextEncoder().encode(secret);
}

function extractSessionCookie(cookieHeader) {
  if (!cookieHeader || typeof cookieHeader !== "string") return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === "session") {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

const io = new Server(port, {
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

io.use(async (socket, next) => {
  try {
    const authToken = socket.handshake.auth && socket.handshake.auth.token;
    const cookieToken = extractSessionCookie(socket.handshake.headers.cookie);
    const token = typeof authToken === "string" && authToken ? authToken : cookieToken;

    if (!token) {
      return next(new Error("Unauthorized: missing session token"));
    }

    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });

    if (typeof payload.id !== "number" || typeof payload.role !== "string") {
      return next(new Error("Unauthorized: invalid token payload"));
    }

    socket.data.user = {
      id: payload.id,
      role: payload.role,
      name: payload.name,
    };
    return next();
  } catch {
    return next(new Error("Unauthorized: invalid or expired token"));
  }
});

io.on("connection", (socket) => {
  socket.on("join_conversation", (convId) => {
    if (typeof convId === "string" && convId.trim().length > 0) {
      socket.join(convId.trim());
    }
  });

  socket.on("send_message", (data) => {
    if (
      !data ||
      typeof data.conversationId !== "string" ||
      data.conversationId.trim().length === 0
    ) {
      return;
    }
    const payload = {
      ...data,
      sender_id: socket.data.user.id,
      sender_role: socket.data.user.role,
    };
    io.to(data.conversationId.trim()).emit("receive_message", payload);
  });
});

console.log(`Socket Server running on port ${port}...`);
