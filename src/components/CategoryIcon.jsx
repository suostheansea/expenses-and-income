import React from 'react';
import {
  Briefcase,
  Laptop,
  Store,
  TrendingUp,
  Gift,
  Wallet,
  Utensils,
  Coffee,
  Car,
  Home,
  ShoppingBag,
  HeartPulse,
  GraduationCap,
  Film,
  Wifi,
  Tag,
  Zap,
  Smartphone,
  Plane,
  Music,
} from 'lucide-react';

const ICON_MAP = {
  Briefcase,
  Laptop,
  Store,
  TrendingUp,
  Gift,
  Wallet,
  Utensils,
  Coffee,
  Car,
  Home,
  ShoppingBag,
  HeartPulse,
  GraduationCap,
  Film,
  Wifi,
  Tag,
  Zap,
  Smartphone,
  Plane,
  Music,
};

export function CategoryIcon({ name, size = 18, ...props }) {
  const IconComp = ICON_MAP[name] || Tag;
  return <IconComp size={size} {...props} />;
}
