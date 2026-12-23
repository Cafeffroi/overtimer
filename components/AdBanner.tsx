import React from 'react';
import ads from '../ads.config.json';

const Banner: React.ComponentType | null = ads.enabled
  ? require('./AdMobBanner').AdMobBanner
  : null;

export function AdBanner() {
  return Banner ? <Banner /> : null;
}
