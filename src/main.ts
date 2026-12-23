import { bootstrapApplication } from '@angular/platform-browser';
import { register as registerSwiper } from 'swiper/element/bundle';
import 'iconify-icon';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// Web components used in templates (<swiper-container>, <iconify-icon>): browser only.
registerSwiper();

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
