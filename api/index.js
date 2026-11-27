import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import authRoutes from './routes/auth.js';
import bannerRoutes from './routes/banners.js';
import clientRoutes from './routes/clients.js';
import homepageSettingsRoutes from './routes/homepageSettings.js';
import productRoutes from './routes/products.js';
import quoteRoutes from './routes/quotes.js';
import reportRoutes from './routes/reports.js';
import salesRoutes from './routes/sales.js';
import serviceRoutes from './routes/services.js';
import userRoutes from './routes/users.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('API Boycell está no ar!');
});

app.use('/api/products', productRoutes);
app.use('/api/quotes', quoteRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/homepage-settings', homepageSettingsRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/reports', reportRoutes);

export default app;
