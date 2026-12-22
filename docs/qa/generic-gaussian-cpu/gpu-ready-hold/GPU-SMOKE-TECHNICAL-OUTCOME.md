# Generic GPU smoke: technical outcome

**STOPPED / dependency setup failed.** This was a single authorized generic-only test, not a G.13 training, architecture, or production release task. The provider-side usage ceiling and effective no-out-of-pocket safeguard were verified before launch. No payment settings or permanent storage were added. Exact financial/account records are retained separately and are intentionally omitted here.

| Gate | Result |
|---|---|
| Harness | Exact archived worker and one-attempt launcher from `9675768bfe43616f9875945f5c33e9aafd7fb9a2`; no modifications |
| Compute | One private ephemeral T4 sandbox; stopped after 83.4 seconds local elapsed |
| Worker state | Provider app confirmed STOPPED, zero active tasks |
| Initial packages | NumPy, Pillow, Ninja, jaxtyping and rich installed successfully |
| Failure | PyTorch CUDA dependency `nvidia-cufft-cu12` queried `pypi.nvidia.com` for wheel metadata; this official package host was absent from the restrictive outbound allowlist. DNS resolution denied; install exited with status 1. |
| Data | No dataset or worker transferred to the remote runtime. The transfer gate follows successful dependency and compiled CUDA preflight plus outbound lockdown, neither reached. No G.13 material or project source sent. |
| Training / metric output | Not reached; no learned model, held-out PSNR/SSIM/LPIPS or measured GPU training performance. Existing local fixed-geometry CPU result remains distinct. |
| Billing status | No billed charge shown at the readback; provider rounding/reporting lag may prevent final reconciliation. No exact billing or account amounts are included in this technical report. |
| Attempts | One attempt consumed; stopped, no retry. |

The launcher failed closed. The result identifies a dependency allowlist gap, not failure of gsplat's reconstruction algorithm. Worker shutdown was verified both in the launcher and through provider app status. Raw runtime log, financial/account evidence and identifiers remain local-only and are not included in this backup.

**Next action requires new owner authorization.** Propose a separate versioned one-shot launcher with only the missing official NVIDIA dependency destination added to setup-time allowlist, after verifying source and compatibility. Maintain the provider cap, isolated generic-only data and strict dependency-before-data gate; no external network after transfer, no persistent volumes or public endpoints. Do not reset the consumed attempt lock or retry the original harness. Alternatively consider a verified compatible prebuilt runtime under newly approved and bounded scope. Neither alternative has been run. No decision on production adoption, no change to original asset locks, no exterior/interior modifications, no claims about as-built fidelity.
