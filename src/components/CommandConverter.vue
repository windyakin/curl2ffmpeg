<template>
  <div>
    <div class="card my-4">
      <div class="card-body">
        <form @submit.prevent="submit">
          <div class="mb-3">
            <label for="command" class="form-label">cURL command</label>
            <textarea v-model="command" @input="result = null" id="command" class="form-control monospace" rows="10" />
          </div>
          <div class="mb-3">
            <label for="filename" class="form-label">Output file name</label>
            <div class="input-group">
              <input v-model="filename" required id="filename" type="text" class="form-control" />
              <button type="button" class="btn btn-outline-secondary d-flex align-items-center" title="Random" aria-label="Random" @click="randomize">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="none" stroke="currentColor" />
                  <circle v-for="([cx, cy], i) in DICE_PIPS[dice - 1]" :key="i" :cx="cx" :cy="cy" r="1.25" />
                </svg>
              </button>
            </div>
          </div>
          <button type="submit" class="btn btn-primary">Convert</button>
        </form>
      </div>
    </div>

    <template v-if="result">
      <div v-if="result.errors.length" class="alert alert-danger" role="alert">
        {{ result.errors.join(' ') }}
      </div>
      <template v-else>
        <div v-if="result.warnings.length" class="alert alert-warning" role="status">
          <div v-for="warning in new Set(result.warnings)" :key="warning">{{ warning }}</div>
        </div>
        <FFMpegCommand v-if="filename.trim()" :url="result.url" :headers="result.headers" :filename="filename" />
        <div v-else class="alert alert-danger" role="alert">Enter an output file name.</div>
      </template>
    </template>
  </div>
</template>

<script>
import { ref } from 'vue';
import CurlCommand from '~/lib/CurlCommand.js';
import FFMpegCommand from '~/components/FFmpegCommand.vue';
import randomFilename from '~/lib/RandomFilename.js';

// Pip positions for each dice face (1 to 6).
const [L, C, R] = [4.75, 8, 11.25];
const DICE_PIPS = [
  [[C, C]],
  [[L, L], [R, R]],
  [[L, L], [C, C], [R, R]],
  [[L, L], [R, L], [L, R], [R, R]],
  [[L, L], [R, L], [C, C], [L, R], [R, R]],
  [[L, L], [R, L], [L, C], [R, C], [L, R], [R, R]]
];

export default {
  components: {
    FFMpegCommand
  },
  setup() {
    const command = ref('');
    const result = ref(null);
    const filename = ref('movie.mp4');
    const dice = ref(5);

    const randomize = () => {
      // Roll a face different from the current one so the icon always changes.
      dice.value = ((dice.value + Math.floor(Math.random() * 5)) % 6) + 1;
      const extension = filename.value.match(/\.([^.]+)$/)?.[1] || 'mp4';
      filename.value = randomFilename({ extension });
    };

    const submit = () => {
      result.value = new CurlCommand(command.value);
    };

    return {
      command,
      result,
      filename,
      dice,
      DICE_PIPS,
      randomize,
      submit
    };
  }
};
</script>

<style>
.monospace {
  font-family: monospace;
}
</style>
