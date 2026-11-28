// backend/src/app.ts
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes';
import passport from 'passport';
import './config/passport'
import puzzleRoutes from './routes/puzzleRoutes';
// import {userRoutes} from './routes/userRoute'
import leaderboardRoutes from './routes/leaderboardRoutes';
import userRoutes from './routes/userRoute';
import gameSessionRoutes from './routes/gameSessionRoutes';
import achievementRoutes from './routes/achievementRoutes';
import adminRoutes from './routes/adminRoutes';
const app = express();

app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());

app.use('/api/auth', authRoutes);
app.use('/api/puzzles', puzzleRoutes);
app.use('/api/users', userRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/games', gameSessionRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/admin', adminRoutes);



export default app;