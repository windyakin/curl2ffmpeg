<template>
  <div>
    <div class="card bg-secondary text-white">
      <div class="card-header">
        <div class="d-flex align-items-center">
          <div class="">Result</div>
          <div class="ms-auto m-n1">
            <button class="btn btn-sm btn-outline-light" v-on:click="copy" :disabled="copyButtonDisabled">
              {{ copyButtonText }}
            </button>
          </div>
        </div>
      </div>
      <div class="card-body">
        <div v-if="copyFailed" role="alert" class="alert alert-warning">
          Clipboard unavailable. Select the command below and copy it manually.
        </div>
        <div class="monospace text-break user-select-all">{{ commandText }}</div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed } from 'vue';
import FFmpegCommand from '~/lib/FFmpegCommand.js';

export default {
  props: {
    url: {
      type: String,
      required: true
    },
    headers: {
      type: Array,
      default: () => []
    },
    filename: {
      type: String,
      required: true
    }
  },
  setup(props) {
    const copyButtonText = ref('Copy');
    const copyButtonDisabled = ref(false);

    const commandText = computed(() => new FFmpegCommand(props.url, props.headers, props.filename).toString());

    const copyFailed = ref(false);
    const copy = async () => {
      copyFailed.value = false;
      copyButtonDisabled.value = true;
      try {
        await navigator.clipboard.writeText(commandText.value);
      } catch {
        copyFailed.value = true;
        copyButtonDisabled.value = false;
        return;
      }
      copyButtonText.value = '✓ Copied';
      setTimeout(() => {
        copyButtonText.value = 'Copy';
        copyButtonDisabled.value = false;
      }, 500);
    };

    return {
      copyFailed,
      copyButtonText,
      copyButtonDisabled,
      copy,
      commandText
    };
  }
};
</script>
