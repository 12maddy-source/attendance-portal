
import app from './app';
import { appConfig } from './config/env';
import { connectDB } from './config/database';

const config = appConfig();

connectDB();

app.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`);
});
