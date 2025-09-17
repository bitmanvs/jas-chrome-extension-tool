@echo off
setlocal enabledelayedexpansion

REM Create result folder if it doesn't exist
if not exist "result" mkdir "result"

REM Only process folders named as YYYY-MM-DD
for /d %%D in (????-??-??) do (
    set "count=0"
    REM Count .txt files in the folder
    for %%F in ("%%D\*.txt") do (
        if exist "%%F" (
            set /a count+=1
        )
    )

    REM Write to result file with lines
    (
        echo -------------------------------------------------------
	echo.
        echo Total Applied Jobs: !count!
        echo.
        REM Write content of each .txt file
        for %%F in ("%%D\*.txt") do (
            if exist "%%F" (
                type "%%F"
                echo.
            )
        )
        echo --------------------------------------------------------
    ) > "result\%%D.txt"
)

endlocal
echo Done!
pause
