import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import coinRoutes from './routes/coinRoutes.js';
import userRoutes from './routes/userRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import { seedAdminAccount } from './services/authService.js';
import {
  notFoundHandler,
  errorHandler,
} from './middleware/errorMiddleware.js';

const app = express();
const server = http.createServer(app);

const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

const io = new Server(server, {
  cors: {
    origin: clientUrl,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
  },
});

app.use(
  cors({
    origin: clientUrl,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.resolve('uploads')));

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/coin', coinRoutes);
app.use('/api/users', userRoutes);
app.use('/api/student', studentRoutes);

io.on('connection', (socket) => {
  socket.emit('system:welcome', {
    message: 'Kết nối thời gian thực UniVerse QNU thành công',
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;
seedAdminAccount()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`UniVerse QNU Server đang chạy tại http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Lỗi khởi tạo tài khoản quản trị:', err);
    process.exit(1);
  });

export { app, io };
