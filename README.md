# curl2ffmpeg

Convert a browser's **Copy as cURL (bash)** command into an FFmpeg download command. Conversion runs in your browser. You run FFmpeg locally.

## Usage

1. In the browser's Network panel, copy a media request as cURL (bash).
2. Paste it into **cURL command**, choose an output file name and click **Convert**.
3. Review the destination URL, headers and any warnings. Click **Copy** and run the result in Bash or Zsh with FFmpeg installed. If clipboard access fails, select the result and copy it manually.

For example, this request

```bash
curl 'https://example.com/movie.m3u8' \
  -H 'Referer: https://example.com/' \
  -A 'Example Browser'
```

produces the following command with the default file name.

```bash
ffmpeg -headers 'Referer: https://example.com/'$'\r\n''User-Agent: Example Browser'$'\r\n' -i 'https://example.com/movie.m3u8' -c copy 'movie.mp4'
```

Both commands may contain cookies, authorization tokens or signed URLs. Keep them private and check the destination before running the command.

## Supported inputs

- One HTTP or HTTPS URL, including `--url URL` and `--url=URL`
- Headers via `-H` or `--header`, user agent via `-A`, inline cookies via `-b` and referer via `-e`, including their long forms
- Single and double quotes, backslash escapes and line continuations

Explicit headers take precedence over equivalent options. The converter does not evaluate shell variables or read cookie files. Request bodies, custom methods and other curl options are not transferred. A warning means the resulting request may behave differently. For multiple requests, unmatched quotes or invalid URLs, correct the input before converting.

## Development

```sh
npm ci
npm run dev
npm test -- --run
npm run build
```

## License

[MIT License](LICENSE)

## Copyright

&copy; 2021 windyakin
