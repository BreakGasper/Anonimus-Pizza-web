<script setup>
import { ref } from 'vue'
import Icono from './Icono.vue'
import { puedeInstalar, yaInstalada, esIOS, instalar } from '../store/instalar.js'
const ayuda = ref(false)
</script>

<template>
  <div v-if="!yaInstalada && (puedeInstalar || esIOS)" class="instalar">
    <button v-if="puedeInstalar" type="button" class="btn claro" @click="instalar">
      <Icono nombre="telefono" :tam="18" class="txt" />Instalar la app
    </button>
    <template v-else>
      <button type="button" class="btn claro" @click="ayuda = !ayuda"><Icono nombre="telefono" :tam="18" class="txt" />Instalar la app</button>
      <p v-if="ayuda" class="desc" style="margin:8px 0 0">En Safari toca <b>Compartir</b> y luego <b>Agregar a pantalla de inicio</b>.</p>
    </template>
  </div>
</template>
