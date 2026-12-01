Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "C:\Users\danie\Desktop\Aplicaciones\EntrenoApp"
WshShell.Run "cmd /c node scripts\sync-zepp-cloud.mjs", 0, False
