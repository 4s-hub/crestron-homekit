# Crestron control system modules for Apple Home

Connect lights, fans, blinds and sensors to Apple Home through a Crestron control system.

## Installer setup

1. [Generate a free license key](https://crestron-homekit.onrender.com/) using the control system serial number. All bridges on the same control system share that serial number and use the same license key.
2. In SIMPL Windows, add the bridge and required accessory modules. Set the control system IP address, HAP port and bridge ID. Paste the key into `License_Key`.
3. Give each accessory the same bridge ID and a unique accessory ID. Connect its signals, compile and upload the program.
4. Pulse `Print_Setup_Code`. On an iPhone on the same network, open **Home → Add Accessory** and pair each bridge using its own `Setup_Code$`.

## Multiple bridges

Use up to four bridges on one control system. Use the same control system IP address for all bridges and assign each a unique bridge ID and an unused TCP port.

| Bridge ID | Example HAP port (TCP) |
|---|---|
| 1 | 51829 |
| 2 | 51830 |
| 3 | 51831 |
| 4 | 51832 |

Each bridge reserves accessory ID `1` for itself and supports up to **149 accessories**. When numbering consecutively:

- **Bridge 1:** Set `Bridge_ID = 1` on its accessories. Assign `Accessory_ID = 2` to the first light, `3` to the next accessory, and continue through `150`.
- **Bridge 2:** Set `Bridge_ID = 2` on its accessories and start again at `Accessory_ID = 2`. The same sequence through `150` is available independently.

**Privacy.** Submitted details are used to issue the license and generate its PDF. The application keeps no submission database.

**Disclaimer.** This unofficial, independently developed community project is provided without warranty.
