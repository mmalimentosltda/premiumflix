import "dotenv/config";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import axios from "axios";

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "premium-flix-secret-key";
const BASEROW_TOKEN = process.env.BASEROW_TOKEN || "LbHCZv1fBbZ7Br96Mq0jCkMbkB6AnJXO";

app.use(express.json());
app.use(cookieParser());

const USERS_TABLE_ID = "5296";

// Baserow Proxy Helpers
async function fetchAllBaserowRows(tableId: string) {
  let allRows: any[] = [];
  let nextUrl = `http://213.199.56.115/api/database/rows/table/${tableId}/?user_field_names=true&size=200`;

  while (nextUrl) {
    const response = await axios.get(nextUrl, {
      headers: { Authorization: `Token ${BASEROW_TOKEN}` }
    });
    allRows = [...allRows, ...(response.data.results || [])];
    nextUrl = response.data.next;
  }
  return allRows;
}

// Baserow Proxy
app.get("/api/content", async (req, res) => {
  try {
    if (!BASEROW_TOKEN || BASEROW_TOKEN === "YOUR_BASEROW_TOKEN") {
      console.error("BASEROW_TOKEN is missing or not configured.");
      return res.status(500).json({ message: "Configuração do Baserow ausente (Token)." });
    }
    const rows = await fetchAllBaserowRows("5297");
    console.log(`Fetched ${rows.length} rows from Content table (5297)`);
    res.json({ results: rows });
  } catch (error: any) {
    console.error("Baserow API Error (Content):", error.response?.data || error.message);
    res.status(500).json({ message: "Erro ao buscar conteúdo do Baserow.", details: error.message });
  }
});

app.get("/api/episodes", async (req, res) => {
  try {
    if (!BASEROW_TOKEN || BASEROW_TOKEN === "YOUR_BASEROW_TOKEN") {
      console.error("BASEROW_TOKEN is missing or not configured.");
      return res.status(500).json({ message: "Configuração do Baserow ausente (Token)." });
    }
    const rows = await fetchAllBaserowRows("5299");
    console.log(`Fetched ${rows.length} rows from Episodes table (5299)`);
    res.json({ results: rows });
  } catch (error: any) {
    console.error("Baserow API Error (Episodes):", error.response?.data || error.message);
    res.status(500).json({ message: "Erro ao buscar episódios do Baserow.", details: error.message });
  }
});

// Auth Endpoints
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, whatsapp } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Nome, email e senha são obrigatórios." });
    }

    // Fetch table fields to see correct names
    const fieldsRes = await axios.get(
      `http://213.199.56.115/api/database/fields/table/${USERS_TABLE_ID}/`,
      {
        headers: { Authorization: `Token ${BASEROW_TOKEN}` }
      }
    );
    console.log("Baserow table fields:", JSON.stringify(fieldsRes.data, null, 2));

    // Check if user already exists
    const users = await fetchAllBaserowRows(USERS_TABLE_ID);
    console.log(`Total users in table ${USERS_TABLE_ID}: ${users.length}`);
    
    // Find email field name dynamically or use a guess
    const emailField = fieldsRes.data.find((f: any) => f.name.toLowerCase().includes('email'))?.name || 'email';
    const nomeField = fieldsRes.data.find((f: any) => f.name.toLowerCase().includes('nome') || f.name.toLowerCase().includes('name'))?.name || 'nome';
    const senhaField = fieldsRes.data.find((f: any) => f.name.toLowerCase().includes('senha') || f.name.toLowerCase().includes('password'))?.name || 'senha';
    const whatsappField = fieldsRes.data.find((f: any) => 
      f.name.toLowerCase().includes('contato') ||
      f.name.toLowerCase().includes('whatsapp') || 
      f.name.toLowerCase().includes('zap')
    )?.name || 'whatsapp';

    console.log("Resolved field names:", { emailField, nomeField, senhaField, whatsappField });

    const existingUser = users.find((u: any) => u[emailField] === email);
    if (existingUser) {
      return res.status(400).json({ message: "Este e-mail já está cadastrado." });
    }

    const payload = {
      [nomeField]: name,
      [emailField]: email,
      [senhaField]: password,
      [whatsappField]: whatsapp || ""
    };

    console.log("Registering user with payload:", JSON.stringify(payload, null, 2));

    // Create user in Baserow
    const baserowRes = await axios.post(
      `http://213.199.56.115/api/database/rows/table/${USERS_TABLE_ID}/?user_field_names=true`,
      payload,
      {
        headers: { Authorization: `Token ${BASEROW_TOKEN}` }
      }
    );

    console.log("Baserow registration response:", baserowRes.data);

    res.status(201).json({ message: "Usuário cadastrado com sucesso!" });
  } catch (error: any) {
    console.error("Registration Error:", error.response?.data || error.message);
    res.status(500).json({ message: "Erro ao realizar cadastro.", details: error.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email e senha são obrigatórios." });
    }

    // Fetch table fields to see correct names
    const fieldsRes = await axios.get(
      `http://213.199.56.115/api/database/fields/table/${USERS_TABLE_ID}/`,
      {
        headers: { Authorization: `Token ${BASEROW_TOKEN}` }
      }
    );
    const emailField = fieldsRes.data.find((f: any) => f.name.toLowerCase().includes('email'))?.name || 'email';
    const senhaField = fieldsRes.data.find((f: any) => f.name.toLowerCase().includes('senha') || f.name.toLowerCase().includes('password'))?.name || 'senha';
    const nomeField = fieldsRes.data.find((f: any) => f.name.toLowerCase().includes('nome') || f.name.toLowerCase().includes('name'))?.name || 'nome';
    const whatsappField = fieldsRes.data.find((f: any) => 
      f.name.toLowerCase().includes('contato') ||
      f.name.toLowerCase().includes('whatsapp') || 
      f.name.toLowerCase().includes('zap')
    )?.name || 'whatsapp';

    const users = await fetchAllBaserowRows(USERS_TABLE_ID);
    console.log(`Login attempt for email: ${email}`);
    const user = users.find((u: any) => u[emailField] === email);

    if (!user) {
      console.log(`User not found for email: ${email}`);
      return res.status(401).json({ message: "E-mail ou senha incorretos." });
    }

    const isPasswordValid = password === user[senhaField];
    console.log(`Password valid for ${email}: ${isPasswordValid}`);

    if (!isPasswordValid) {
      return res.status(401).json({ message: "E-mail ou senha incorretos." });
    }

    const token = jwt.sign(
      { id: user.id, email: user[emailField], name: user[nomeField] },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.json({
      user: {
        id: user.id,
        name: user[nomeField],
        email: user[emailField],
        whatsapp: user[whatsappField],
        subscription: "active" // Mocking subscription for now
      }
    });
  } catch (error: any) {
    console.error("Login Error:", error.response?.data || error.message);
    res.status(500).json({ message: "Erro ao realizar login.", details: error.message });
  }
});

app.post("/api/auth/logout", (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logout realizado com sucesso." });
});

app.get("/api/auth/me", async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ message: "Não autenticado." });

    const decoded: any = jwt.verify(token, JWT_SECRET);

    // Fetch table fields to see correct names
    const fieldsRes = await axios.get(
      `http://213.199.56.115/api/database/fields/table/${USERS_TABLE_ID}/`,
      {
        headers: { Authorization: `Token ${BASEROW_TOKEN}` }
      }
    );
    const emailField = fieldsRes.data.find((f: any) => f.name.toLowerCase().includes('email'))?.name || 'email';
    const nomeField = fieldsRes.data.find((f: any) => f.name.toLowerCase().includes('nome') || f.name.toLowerCase().includes('name'))?.name || 'nome';
    const whatsappField = fieldsRes.data.find((f: any) => 
      f.name.toLowerCase().includes('contato') ||
      f.name.toLowerCase().includes('whatsapp') || 
      f.name.toLowerCase().includes('zap')
    )?.name || 'whatsapp';

    const users = await fetchAllBaserowRows(USERS_TABLE_ID);
    const user = users.find((u: any) => u.id === decoded.id);

    if (!user) return res.status(401).json({ message: "Usuário não encontrado." });

    res.json({
      user: {
        id: user.id,
        name: user[nomeField],
        email: user[emailField],
        whatsapp: user[whatsappField],
        subscription: "active"
      }
    });
  } catch (error) {
    res.status(401).json({ message: "Token inválido." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
