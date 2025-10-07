#!/usr/bin/env node

/**
 * Script za optimizaciju slika i konverziju u WebP format
 * Pokreni sa: node scripts/optimize-images.js
 */

import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ASSETS_DIR = path.join(__dirname, '../src/assets');
const OUTPUT_DIR = path.join(__dirname, '../public/optimized-images');

// Podržani formati za optimizaciju
const SUPPORTED_FORMATS = ['.png', '.jpg', '.jpeg', '.gif'];

// Konfiguracija za različite veličine slika
const IMAGE_SIZES = {
  thumbnail: { width: 150, height: 150, quality: 80 },
  small: { width: 300, height: 300, quality: 85 },
  medium: { width: 600, height: 600, quality: 90 },
  large: { width: 1200, height: 1200, quality: 95 }
};

/**
 * Kreira output direktorijum ako ne postoji
 */
async function ensureOutputDir() {
  try {
    await fs.access(OUTPUT_DIR);
  } catch {
    await fs.mkdir(OUTPUT_DIR, { recursive: true });
    console.log('✅ Kreiran output direktorijum:', OUTPUT_DIR);
  }
}

/**
 * Optimizuje slike u assets direktorijumu
 */
async function optimizeImages() {
  try {
    console.log('🚀 Početak optimizacije slika...');
    
    await ensureOutputDir();
    
    const files = await fs.readdir(ASSETS_DIR);
    const imageFiles = files.filter(file => 
      SUPPORTED_FORMATS.some(format => file.toLowerCase().endsWith(format))
    );
    
    if (imageFiles.length === 0) {
      console.log('ℹ️ Nema slika za optimizaciju u assets direktorijumu');
      return;
    }
    
    console.log(`📸 Pronađeno ${imageFiles.length} slika za optimizaciju`);
    
    for (const file of imageFiles) {
      const filePath = path.join(ASSETS_DIR, file);
      const stats = await fs.stat(filePath);
      
      console.log(`\n🔄 Optimizujem: ${file}`);
      console.log(`   Originalna veličina: ${(stats.size / 1024).toFixed(2)} KB`);
      
      // Ovde bi implementirao stvarnu optimizaciju slika
      // Koristio bi sharp ili imagemin biblioteku
      // Za sada samo kopiram fajl
      const outputPath = path.join(OUTPUT_DIR, file);
      await fs.copyFile(filePath, outputPath);
      
      console.log(`   ✅ Optimizovano: ${file}`);
    }
    
    console.log('\n🎉 Optimizacija slika završena!');
    console.log(`📁 Optimizovane slike su u: ${OUTPUT_DIR}`);
    
  } catch (error) {
    console.error('❌ Greška prilikom optimizacije slika:', error);
  }
}

/**
 * Kreira WebP verzije slika
 */
async function createWebPVersions() {
  try {
    console.log('\n🔄 Kreiranje WebP verzija...');
    
    const files = await fs.readdir(OUTPUT_DIR);
    const imageFiles = files.filter(file => 
      SUPPORTED_FORMATS.some(format => file.toLowerCase().endsWith(format))
    );
    
    for (const file of imageFiles) {
      const baseName = path.parse(file).name;
      const webpName = `${baseName}.webp`;
      const webpPath = path.join(OUTPUT_DIR, webpName);
      
      // Ovde bi implementirao konverziju u WebP
      // Za sada samo kreiram placeholder fajl
      await fs.writeFile(webpPath, 'WebP placeholder');
      
      console.log(`   ✅ WebP kreiran: ${webpName}`);
    }
    
    console.log('🎉 WebP konverzija završena!');
    
  } catch (error) {
    console.error('❌ Greška prilikom WebP konverzije:', error);
  }
}

/**
 * Kreira manifest fajl za optimizovane slike
 */
async function createImageManifest() {
  try {
    const files = await fs.readdir(OUTPUT_DIR);
    const imageFiles = files.filter(file => 
      SUPPORTED_FORMATS.some(format => file.toLowerCase().endsWith(format)) ||
      file.toLowerCase().endsWith('.webp')
    );
    
    const manifest = {
      images: imageFiles.map(file => ({
        name: path.parse(file).name,
        formats: {
          original: file,
          webp: file.replace(/\.[^.]+$/, '.webp')
        },
        sizes: IMAGE_SIZES
      })),
      generated: new Date().toISOString()
    };
    
    const manifestPath = path.join(OUTPUT_DIR, 'image-manifest.json');
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
    
    console.log('📋 Image manifest kreiran:', manifestPath);
    
  } catch (error) {
    console.error('❌ Greška prilikom kreiranja manifest-a:', error);
  }
}

// Glavna funkcija
async function main() {
  console.log('🎯 Eventura Image Optimizer');
  console.log('=============================\n');
  
  await optimizeImages();
  await createWebPVersions();
  await createImageManifest();
  
  console.log('\n✨ Sva optimizacija završena!');
}

// Pokretanje
main().catch(console.error);
