mod args;
mod counter;

use args::ArgSet;
use counter::{
    Counts, Flags, count_reader, print_files_results, print_input_text_results, process_files,
};
use std::convert::TryInto;
use std::io::{self, Cursor};
use std::path::PathBuf;

fn capture_output<F>(f: F) -> io::Result<String>
where
    F: FnOnce(&mut Cursor<Vec<u8>>) -> io::Result<()>,
{
    let mut buffer = Cursor::new(Vec::new());
    f(&mut buffer)?;
    Ok(String::from_utf8_lossy(&buffer.into_inner()).to_string())
}

#[tauri::command]
fn count_input_text(input: String, flags: Option<Vec<String>>) -> Result<String, String> {
    let mut my_flags = Flags {
        bytes: false,
        lines: false,
        words: false,
        chars: false,
    };
    let custom_flags = [
        "-c", "--bytes", "-l", "--lines", "-w", "--words", "-m", "--chars", "--help",
    ];

    let args_set: ArgSet = ((flags.unwrap_or_default()), &custom_flags[..])
        .try_into()
        .map_err(|e: String| e.to_string())?;

    my_flags.bytes = args_set.has("--bytes") || args_set.has("-c");
    my_flags.lines = args_set.has("--lines") || args_set.has("-l");
    my_flags.words = args_set.has("--words") || args_set.has("-w");
    my_flags.chars = args_set.has("--chars") || args_set.has("-m");

    if !my_flags.bytes && !my_flags.lines && !my_flags.words && !my_flags.chars {
        my_flags.bytes = true;
        my_flags.lines = true;
        my_flags.words = true;
    }

    let reader = input.as_bytes();
    let counts: Counts = count_reader(reader, &my_flags).map_err(|e| e.to_string())?;

    capture_output(|writer| print_input_text_results(writer, &counts, &my_flags))
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn count_files(files: Vec<PathBuf>, flags: Option<Vec<String>>) -> Result<String, String> {
    let mut my_flags = Flags {
        bytes: false,
        lines: false,
        words: false,
        chars: false,
    };
    let custom_flags = [
        "-c", "--bytes", "-l", "--lines", "-w", "--words", "-m", "--chars", "--help",
    ];

    let args_set: ArgSet = ((flags.unwrap_or_default()), &custom_flags[..])
        .try_into()
        .map_err(|e: String| e.to_string())?;

    my_flags.bytes = args_set.has("--bytes") || args_set.has("-c");
    my_flags.lines = args_set.has("--lines") || args_set.has("-l");
    my_flags.words = args_set.has("--words") || args_set.has("-w");
    my_flags.chars = args_set.has("--chars") || args_set.has("-m");

    if !my_flags.bytes && !my_flags.lines && !my_flags.words && !my_flags.chars {
        my_flags.bytes = true;
        my_flags.lines = true;
        my_flags.words = true;
    }

    let results = process_files(&files, &my_flags);

    capture_output(|writer| print_files_results(writer, &results, &my_flags))
        .map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![count_input_text, count_files])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
