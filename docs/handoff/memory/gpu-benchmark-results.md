---
name: gpu-benchmark-results
description: "Oct 2026 YuE2/Qwen benchmarks on Runpod 5090/5080/3090 vs Mac M1 Ultra, for a PC build decision; full numbers + takeaways"
metadata:
  node_type: memory
  type: project
  originSessionId: 6f0cbf0e-dac9-403c-af36-bfc817ea73b0
  modified: 2026-10-04T08:05:19.692Z
---

On 2026-10-04 the user benchmarked their ComfyUI workflows (YuE2 music, Qwen-Image 2.1) on Runpod GPUs against their Mac Studio M1 Ultra (64 GB). Full write-up: `~/ai/runpod-comfyui/results/gpu-benchmark-results.txt`. Test kit: `~/ai/runpod-comfyui/` (setup.sh, quick_test.sh, quick_bench.py).

**Full test** (ep03 song 02 "Cold Ledger", seed 1002, YuE2 3B bf16; Qwen Q8 + 8B bf16 encoder, 1024px, 25 steps):
- 5090: song 2.3 min (incl. ~1 min model load), image 14 s
- Mac (new flags `--gpu-only --force-fp16`): song 8.1 min
- Mac (old flags): song 13.8 min on 3 Oct; 64 min on 4 Oct

**Quick test** (30 s YuE2 clip; Qwen Q4_K_M 1024px 25 steps; time after warm-up):
- 5080: clip 43 s, image 24 s
- 3090: clip 50 s, image 36 s
- 5070 Ti (est., not on Runpod): ~48-50 s, ~27 s
- Mac (new flags): clip 88 s (incl. load), image 199 s (8B bf16 encoder; w4a8 encoder doesn't run on MPS)
- Mac (old flags): clip 17 min 47 s

**Video test** (Wan 2.2 TI2V-5B fp16, 832x480, 121 frames = 5 s, 20 steps; after warm-up):
- 5080: 88.5 s; 3090: 133.7 s; 5070 Ti est. ~100 s; Mac: 761.7 s (12.7 min), so GPUs are 6-9x faster
- On the Mac, ComfyUI's uni_pc sampler gives garbage on MPS (not a precision issue, every dtype and flag tried); use euler
- Kit: wan_test.sh (pod) and wan_bench.py (SAMPLER setting) in ~/ai/runpod-comfyui/

**Big video test** (Wan 2.2 14B fp8 high+low experts + Lightning 4-step LoRAs, 1280x720, 81 frames = 5 s):
- 5080: 259.2 s; 3090: 426.6 s (5080 1.65x faster despite 16 GB; weights stream from RAM); 5070 Ti est. ~290-300 s
- The user rejected a 4090 ("it needs to be a 5080 or 5070ti"); the choice is between those two
- Runpod hosts can fail with "CUDA unknown error"; test torch.zeros(1).cuda() before running. Pods without a public IP: use the proxy with `ssh -tt` and commands on stdin

**Takeaways:** music on NVIDIA is ~2x faster than the Mac on the new flags, and the 3090, 5080 and 5070 Ti are about equal (memory-bandwidth bound). Images are 5-14x faster on NVIDIA, and this is the main reason to buy a GPU. 24 GB (3090) fits the user's normal Qwen setup (Q8 + 17.5 GB encoder); 16 GB cards would swap models between prompts.

**Why:** the user is deciding on a PC/GPU build (considering a 3090 or 5070 Ti) to run these workflows.
**How to apply:** quote these numbers instead of re-estimating. On Runpod use minCudaVersion 13.0 (comfy-kitchen fails on CUDA 12.8 hosts), check the host's download speed first, and delete pods when a test finishes. Mac ComfyUI should launch with `--use-pytorch-cross-attention --gpu-only --force-fp16`; listen to the fp16 output before relying on that flag. Related: [[lockin-mix-music]]
