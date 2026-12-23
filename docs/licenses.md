# 外部素材与许可证

所有素材都可以离线随游戏分发，来源与许可证记录如下。替换或新增素材时必须在这里补一行。

## PBR 贴图（ambientCG，CC0-1.0）

来源：https://ambientcg.com/ ，均为 1K JPG 套件，取 `Color`、`NormalGL`、`Roughness` 三张。

| 文件前缀 | ambientCG 资产 | 用途 | 许可证 |
| --- | --- | --- | --- |
| `asphalt_` | Asphalt033 | 车道柏油 | CC0 1.0 |
| `paving_` | PavingStones153 | 人行道铺装 | CC0 1.0 |
| `lawn_` | Grass005 | 草坪 | CC0 1.0 |
| `brick_` | Bricks113A | 砖墙立面 | CC0 1.0 |
| `plaster_` | PaintedPlaster017 | 抹灰墙面 | CC0 1.0 |
| `concrete_` | Concrete034 | 混凝土/球场基面 | CC0 1.0 |

CC0 1.0 全文：https://creativecommons.org/publicdomain/zero/1.0/

## 内置素材

| 素材 | 来源 | 许可证 |
| --- | --- | --- |
| `web/feline.bin`、程序化猫与场景几何 | 项目内生成（`tools/sculpt.py`、`web/*.js`） | 随项目 |
| `web/sound/*.mp3` | 项目内剪辑/生成，见 `web/sound/credits.txt` | 见该文件 |
| `参考视频.mp4` | 用户提供，仅作内部参考 | 不作分发 |

## 第三方代码

| 依赖 | 版本 | 许可证 |
| --- | --- | --- |
| three | 0.180.0 | MIT |
| ws | 8.23.3 | MIT |
| qrcode | 1.5.4 | MIT |
