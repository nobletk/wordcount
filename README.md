# Word Count

A desktop word count tool built with Tauri (Rust + JS). Supports text input, file uploads via drag-and-drop, and customizable counts (lines, words, bytes, chars).

## Screenshots

![Main App UI](screenshots/1.png)  
*Main interface with file upload and checkboxes.*

![Text Input Example](screenshots/3.png)  
*Text Input in action.*

![Output Table](screenshots/2.png)  
*Example results table.*

## Usage
Use the app's UI: Checkboxes for count options, text input or file drop/upload, and view results in the output table.

## Setup

### Prerequisites
- Rust and Cargo (install via [rustup.rs](https://rustup.rs/))
- Bun (for frontend package management; install via `curl -fsSL https://bun.sh/install | bash` or your package manager)
- Tauri CLI (install globally with `cargo install tauri-cli`)

### Installation
1. Clone the repository:

```shell
git clone https://github.com/nobletk/wordcount
```

2. Install frontend dependencies (using Bun):

```shell
bun install
```

3. No additional Rust dependencies needed beyond what's in `Cargo.toml`—Cargo will handle them during builds.

## Development
Run the app in dev mode using Cargo (watches for changes):

```shell
cargo tauri dev
```
This builds the Rust backend and launches the Tauri window with hot-reloading for frontend (JS/CSS/HTML).
