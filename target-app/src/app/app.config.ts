import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { provideNzI18n, es_ES } from 'ng-zorro-antd/i18n';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import {
  HomeOutline,
  ContactsOutline,
  ClusterOutline,
  ProfileOutline,
  BarChartOutline,
  BellOutline,
  LogoutOutline,
  SettingOutline,
  UserOutline,
  MailOutline,
  CalendarOutline,
  TeamOutline,
} from '@ant-design/icons-angular/icons';

import { routes } from './app.routes';

registerLocaleData(localeEs);

const ICONS = [
  HomeOutline,
  ContactsOutline,
  ClusterOutline,
  ProfileOutline,
  BarChartOutline,
  BellOutline,
  LogoutOutline,
  SettingOutline,
  UserOutline,
  MailOutline,
  CalendarOutline,
  TeamOutline,
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimationsAsync(),
    provideNzI18n(es_ES),
    provideNzIcons(ICONS),
  ],
};
